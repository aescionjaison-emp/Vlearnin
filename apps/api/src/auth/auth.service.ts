import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "crypto";
import * as argon2 from "argon2";
import { PrismaService } from "../prisma/prisma.service";
import { EmailService } from "../common/email.service";
import { getEffectivePermissions } from "./rbac";

export const SESSION_COOKIE_NAME = "vlearnin_admin_session";
export const CSRF_COOKIE_NAME = "vlearnin_csrf_token";

const OTP_EXPIRY_MINUTES = 5;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_MAX_ATTEMPTS = 5;

const DEMO_ADMIN_OTPS: Record<string, string> = {
  "admin.demo@vlearnin.example": "739241",
  "manager.demo@vlearnin.example": "583926",
};

function isDemoModeAllowed(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.DEMO_MODE === "true";
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function hashOtp(otp: string, email: string): string {
  return createHash("sha256").update(`${email.toLowerCase()}:${otp}`).digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  private ensureDbReady() {
    if (!this.prisma.isConnected) {
      throw new UnauthorizedException("Database is not configured");
    }
  }

  async login(email: string, password: string, ipAddress?: string, userAgent?: string) {
    this.ensureDbReady();
    const normalizedEmail = email.trim().toLowerCase();
    const admin = await this.prisma.adminUser.findUnique({
      where: { email: normalizedEmail },
    });

    if (
      !admin ||
      !admin.isActive ||
      admin.accountStatus !== "ACTIVE" ||
      !admin.passwordHash
    ) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const valid = await argon2.verify(admin.passwordHash, password);
    if (!valid) {
      await this.prisma.auditLog.create({
        data: {
          actorId: admin.id,
          actorEmail: admin.email,
          actorRole: admin.role,
          action: "ADMIN_LOGIN_FAILED",
          entityType: "AdminUser",
          entityId: admin.id,
          result: "FAILURE",
          ipAddress: ipAddress || null,
        },
      });
      throw new UnauthorizedException("Invalid email or password");
    }

    return this.createAdminSession(admin, "ADMIN_LOGIN", ipAddress, userAgent);
  }

  async requestAdminOtp(email: string, ipAddress?: string) {
    this.ensureDbReady();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      throw new BadRequestException("Valid email address is required");
    }

    const admin = await this.prisma.adminUser.findUnique({
      where: { email: normalizedEmail },
    });

    const genericResponse = {
      ok: true,
      message:
        "If this email is registered as an authorized VLearnin administrator, a 6-digit verification code has been sent.",
      expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
      cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    };

    if (!admin || !admin.isActive || admin.accountStatus !== "ACTIVE") {
      return genericResponse;
    }

    const latestChallenge = await this.prisma.adminOtpChallenge.findFirst({
      where: {
        email: normalizedEmail,
        usedAt: null,
      },
      orderBy: { createdAt: "desc" },
    });

    if (latestChallenge) {
      const elapsedMs = Date.now() - latestChallenge.createdAt.getTime();
      const isDemoBypass = isDemoModeAllowed() && normalizedEmail in DEMO_ADMIN_OTPS;
      if (!isDemoBypass && elapsedMs < OTP_RESEND_COOLDOWN_SECONDS * 1000) {
        const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_SECONDS * 1000 - elapsedMs) / 1000);
        throw new BadRequestException(
          `Please wait ${waitSec} seconds before requesting another verification code.`,
        );
      }

      await this.prisma.adminOtpChallenge.updateMany({
        where: { email: normalizedEmail, usedAt: null },
        data: { usedAt: new Date() },
      });
    }

    const otp =
      isDemoModeAllowed() && DEMO_ADMIN_OTPS[normalizedEmail]
        ? DEMO_ADMIN_OTPS[normalizedEmail]
        : String(randomInt(100000, 1000000));

    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await this.prisma.adminOtpChallenge.create({
      data: {
        adminUserId: admin.id,
        email: normalizedEmail,
        otpHash: hashOtp(otp, normalizedEmail),
        expiresAt,
        ipAddress: ipAddress || null,
      },
    });

    await this.emailService.sendMail({
      to: normalizedEmail,
      subject: "VLearnin Admin Portal — Your 6-Digit Verification Code",
      html: `
        <div style="font-family: 'DM Sans', Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #E2E8F0; border-radius: 12px;">
          <p style="font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #2463A6; margin: 0 0 8px;">VLearnin Administrator Access</p>
          <h2 style="color: #10264A; margin: 0 0 12px;">One-Time Verification Code</h2>
          <p style="color: #526477; font-size: 14px; line-height: 1.6;">Use this 6-digit code to sign in to the VLearnin Admin Management System. It expires in <strong>${OTP_EXPIRY_MINUTES} minutes</strong> and can only be used once.</p>
          <div style="margin: 20px 0; padding: 16px; background: #F1F6FB; border: 1px solid #D8E2EE; border-radius: 8px; text-align: center; font-size: 28px; font-weight: 700; letter-spacing: 0.25em; color: #10264A;">${otp}</div>
          <p style="color: #6B7280; font-size: 12px; margin: 0;">If you did not request this code, ignore this message. Do not share this code with anyone.</p>
        </div>
      `,
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: admin.role,
        action: "ADMIN_OTP_REQUESTED",
        entityType: "AdminOtpChallenge",
        entityId: admin.id,
        ipAddress: ipAddress || null,
      },
    });

    return genericResponse;
  }

  async verifyAdminOtp(
    email: string,
    otp: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    this.ensureDbReady();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedOtp = otp.trim();

    if (!/^\d{6}$/.test(normalizedOtp)) {
      throw new UnauthorizedException("Verification code must be 6 digits");
    }

    const challenge = await this.prisma.adminOtpChallenge.findFirst({
      where: {
        email: normalizedEmail,
        usedAt: null,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!challenge || challenge.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException("Invalid or expired verification code");
    }

    if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
      await this.prisma.adminOtpChallenge.update({
        where: { id: challenge.id },
        data: { usedAt: new Date() },
      });
      throw new UnauthorizedException(
        "Maximum verification attempts exceeded. Please request a new code.",
      );
    }

    const candidateHash = hashOtp(normalizedOtp, normalizedEmail);
    if (!safeEqualHex(candidateHash, challenge.otpHash)) {
      await this.prisma.adminOtpChallenge.update({
        where: { id: challenge.id },
        data: { attempts: { increment: 1 } },
      });
      throw new UnauthorizedException("Invalid or expired verification code");
    }

    const admin = await this.prisma.adminUser.findUnique({
      where: { email: normalizedEmail },
    });

    if (!admin || !admin.isActive || admin.accountStatus !== "ACTIVE") {
      throw new UnauthorizedException("Administrator account is inactive");
    }

    await this.prisma.adminOtpChallenge.update({
      where: { id: challenge.id },
      data: { usedAt: new Date() },
    });

    return this.createAdminSession(admin, "ADMIN_OTP_VERIFIED", ipAddress, userAgent);
  }

  private async createAdminSession(
    admin: {
      id: string;
      email: string;
      name: string;
      role: string;
      permissions: unknown;
      avatarUrl?: string | null;
      phone?: string | null;
    },
    auditAction: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const rawToken = randomBytes(32).toString("hex");
    const csrfToken = randomBytes(24).toString("hex");
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);

    await this.prisma.adminSession.create({
      data: {
        adminUserId: admin.id,
        tokenHash,
        csrfToken,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
        expiresAt,
      },
    });

    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: admin.role,
        action: auditAction,
        entityType: "AdminUser",
        entityId: admin.id,
        ipAddress: ipAddress || null,
      },
    });

    return {
      rawToken,
      csrfToken,
      expiresAt,
      user: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        permissions: getEffectivePermissions(admin.role, admin.permissions),
        avatarUrl: admin.avatarUrl || null,
        phone: admin.phone || null,
      },
    };
  }

  async validateSession(rawToken: string) {
    if (!this.prisma.isConnected || !rawToken) return null;

    const tokenHash = hashToken(rawToken);
    const session = await this.prisma.adminSession.findUnique({
      where: { tokenHash },
      include: { adminUser: true },
    });

    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      return null;
    }

    return session;
  }

  async logout(rawToken: string, ipAddress?: string) {
    if (!this.prisma.isConnected || !rawToken) return;

    const tokenHash = hashToken(rawToken);
    const session = await this.prisma.adminSession.findUnique({
      where: { tokenHash },
      include: { adminUser: true },
    });

    if (session) {
      await this.prisma.adminSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });

      await this.prisma.auditLog.create({
        data: {
          actorId: session.adminUserId,
          actorEmail: session.adminUser.email,
          actorRole: session.adminUser.role,
          action: "ADMIN_LOGOUT",
          entityType: "AdminUser",
          entityId: session.adminUserId,
          ipAddress: ipAddress || null,
        },
      });
    }
  }
}
