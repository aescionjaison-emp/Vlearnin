import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { createHash, randomBytes } from "crypto";
import * as argon2 from "argon2";
import { PrismaService } from "../prisma/prisma.service";
import { EmailService } from "../common/email.service";
import { PdfService } from "../common/pdf.service";

export const STUDENT_SESSION_COOKIE_NAME = "vlearnin_student_session";
export const STUDENT_CSRF_COOKIE_NAME = "vlearnin_student_csrf";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function generateStudentCode(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `VLN-STU-${num}`;
}

@Injectable()
export class StudentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly pdfService: PdfService,
  ) {}

  private ensureDbReady() {
    if (!this.prisma.isConnected) {
      throw new UnauthorizedException("Database is not configured");
    }
  }

  private sanitizeStudent(s: {
    id: string;
    studentCode: string;
    fullName: string;
    displayName: string | null;
    email: string | null;
    phone: string | null;
    city: string | null;
    qualification: string | null;
    collegeName: string | null;
    interestedProgramme: string | null;
    preferredMode: string;
    avatarUrl: string | null;
    accountStatus: string;
    emailVerified: boolean;
    createdAt: Date;
  }) {
    return {
      id: s.id,
      studentCode: s.studentCode,
      fullName: s.fullName,
      displayName: s.displayName,
      email: s.email,
      phone: s.phone,
      city: s.city,
      qualification: s.qualification,
      collegeName: s.collegeName,
      interestedProgramme: s.interestedProgramme,
      preferredMode: s.preferredMode,
      avatarUrl: s.avatarUrl,
      accountStatus: s.accountStatus,
      emailVerified: s.emailVerified,
      createdAt: s.createdAt,
      role: "STUDENT" as const,
    };
  }

  private async createStudentSession(
    studentId: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const rawToken = randomBytes(32).toString("hex");
    const csrfToken = randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.studentSession.create({
      data: {
        studentId,
        tokenHash: hashToken(rawToken),
        csrfToken,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
        expiresAt,
      },
    });

    return { rawToken, csrfToken, expiresAt };
  }

  async register(
    input: {
      fullName: string;
      email: string;
      password: string;
      phone?: string;
      college?: string;
      degree?: string;
      graduationYear?: string;
      city?: string;
    },
    ipAddress?: string,
    userAgent?: string,
  ) {
    this.ensureDbReady();
    const email = input.email.trim().toLowerCase();
    const existing = await this.prisma.student.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException("An account with this email already exists");
    }

    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
    });
    const rawVerifyToken = randomBytes(24).toString("hex");

    const student = await this.prisma.student.create({
      data: {
        studentCode: generateStudentCode(),
        fullName: input.fullName.trim(),
        email,
        passwordHash,
        phone: input.phone?.trim() || null,
        collegeName: input.college?.trim() || null,
        qualification: input.degree?.trim() || null,
        city: input.city?.trim() || null,
        accountStatus: "ACTIVE",
        emailVerified: false,
        emailVerifyTokenHash: hashToken(rawVerifyToken),
      },
    });

    await this.prisma.notification.create({
      data: {
        recipientType: "STUDENT",
        recipientId: student.id,
        title: "Welcome to VLearnin Student Portal",
        message:
          "Your student account has been created. Explore our 30-hour practical certification programmes to enroll.",
        category: "SUCCESS",
        link: "/courses",
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorEmail: student.email,
        actorRole: "STUDENT",
        action: "STUDENT_REGISTERED",
        entityType: "Student",
        entityId: student.id,
        ipAddress: ipAddress || null,
      },
    });

    const appUrl = process.env.PUBLIC_WEB_URL || "http://localhost:3000";
    await this.emailService.sendMail({
      to: student.email || email,
      subject: "Verify your VLearnin Student Account",
      html: `<p>Dear ${student.fullName},</p><p>Welcome to VLearnin Academy! Please verify your email address by opening <a href="${appUrl}/student/login?verify=${rawVerifyToken}">this verification link</a>.</p>`,
    });

    const session = await this.createStudentSession(student.id, ipAddress, userAgent);
    return {
      ...session,
      student: this.sanitizeStudent(student),
    };
  }

  async login(
    email: string,
    password: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    this.ensureDbReady();
    const normalized = email.trim().toLowerCase();
    const student = await this.prisma.student.findUnique({
      where: { email: normalized },
    });

    if (!student || !student.passwordHash) {
      throw new UnauthorizedException("Invalid email or password");
    }

    if (student.accountStatus !== "ACTIVE") {
      throw new ForbiddenException(
        "Your student account is suspended or archived. Please contact VLearnin support.",
      );
    }

    const valid = await argon2.verify(student.passwordHash, password);
    if (!valid) {
      await this.prisma.auditLog.create({
        data: {
          actorEmail: student.email,
          actorRole: "STUDENT",
          action: "STUDENT_LOGIN_FAILED",
          entityType: "Student",
          entityId: student.id,
          result: "FAILURE",
          ipAddress: ipAddress || null,
        },
      });
      throw new UnauthorizedException("Invalid email or password");
    }

    const session = await this.createStudentSession(student.id, ipAddress, userAgent);
    await this.prisma.auditLog.create({
      data: {
        actorEmail: student.email,
        actorRole: "STUDENT",
        action: "STUDENT_LOGIN",
        entityType: "Student",
        entityId: student.id,
        ipAddress: ipAddress || null,
      },
    });

    return {
      ...session,
      student: this.sanitizeStudent(student),
    };
  }

  async googleLogin(idToken: string, ipAddress?: string, userAgent?: string) {
    this.ensureDbReady();
    if (!idToken) {
      throw new BadRequestException("Google ID token is required");
    }

    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
    );
    if (!res.ok) {
      throw new UnauthorizedException("Invalid Google authentication token");
    }
    const payload = (await res.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    };

    if (!payload.email || !payload.sub) {
      throw new UnauthorizedException("Google account email could not be verified");
    }

    const email = payload.email.trim().toLowerCase();
    let student = await this.prisma.student.findUnique({ where: { email } });

    if (!student) {
      student = await this.prisma.student.create({
        data: {
          studentCode: generateStudentCode(),
          fullName: payload.name || email.split("@")[0],
          email,
          googleUid: payload.sub,
          avatarUrl: payload.picture || null,
          accountStatus: "ACTIVE",
          emailVerified: true,
        },
      });
    } else {
      if (student.accountStatus !== "ACTIVE") {
        throw new ForbiddenException("Your student account is suspended or archived.");
      }
      student = await this.prisma.student.update({
        where: { id: student.id },
        data: {
          googleUid: student.googleUid || payload.sub,
          emailVerified: true,
          avatarUrl: student.avatarUrl || payload.picture || null,
        },
      });
    }

    const session = await this.createStudentSession(student.id, ipAddress, userAgent);
    return {
      ...session,
      student: this.sanitizeStudent(student),
    };
  }

  async forgotPassword(email: string) {
    this.ensureDbReady();
    const normalized = email.trim().toLowerCase();
    const student = await this.prisma.student.findUnique({
      where: { email: normalized },
    });

    if (student && student.accountStatus === "ACTIVE" && student.email) {
      const rawResetToken = randomBytes(24).toString("hex");
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await this.prisma.student.update({
        where: { id: student.id },
        data: {
          resetTokenHash: hashToken(rawResetToken),
          resetTokenExpiresAt: expiresAt,
        },
      });

      const appUrl = process.env.PUBLIC_WEB_URL || "http://localhost:3000";
      await this.emailService.sendMail({
        to: student.email,
        subject: "VLearnin Student Portal — Password Reset",
        html: `<p>Dear ${student.fullName},</p><p>Use this link to reset your VLearnin Student Portal password (valid for 30 minutes): <a href="${appUrl}/student/forgot-password?token=${rawResetToken}">Reset Password</a></p>`,
      });
    }

    return {
      ok: true,
      message:
        "If an account exists for that email address, password reset instructions have been sent.",
    };
  }

  async resetPassword(token: string, newPassword: string) {
    this.ensureDbReady();
    const tokenHash = hashToken(token);
    const student = await this.prisma.student.findFirst({
      where: {
        resetTokenHash: tokenHash,
        resetTokenExpiresAt: { gt: new Date() },
      },
    });

    if (!student) {
      throw new BadRequestException("Invalid or expired password reset token");
    }

    const passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });

    await this.prisma.student.update({
      where: { id: student.id },
      data: {
        passwordHash,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
      },
    });

    await this.prisma.studentSession.updateMany({
      where: { studentId: student.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return { ok: true, message: "Password updated successfully. Please sign in." };
  }

  async verifyEmail(token: string) {
    this.ensureDbReady();
    const student = await this.prisma.student.findFirst({
      where: { emailVerifyTokenHash: hashToken(token) },
    });

    if (!student) {
      throw new BadRequestException("Invalid email verification token");
    }

    await this.prisma.student.update({
      where: { id: student.id },
      data: { emailVerified: true, emailVerifyTokenHash: null },
    });

    return { ok: true, message: "Email verified successfully." };
  }

  async validateSession(rawToken: string) {
    if (!this.prisma.isConnected || !rawToken) return null;

    const session = await this.prisma.studentSession.findUnique({
      where: { tokenHash: hashToken(rawToken) },
      include: { student: true },
    });

    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      return null;
    }

    return session;
  }

  async logout(rawToken: string) {
    if (!this.prisma.isConnected || !rawToken) return;
    await this.prisma.studentSession.updateMany({
      where: { tokenHash: hashToken(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async getMe(studentId: string) {
    const student = await this.prisma.student.findUnique({
      where: { id: studentId },
    });
    if (!student) {
      throw new NotFoundException("Student account not found");
    }
    const unreadNotifications = await this.prisma.notification.count({
      where: { recipientType: "STUDENT", recipientId: studentId, isRead: false },
    });
    return {
      student: this.sanitizeStudent(student),
      unreadNotifications,
    };
  }

  async updateProfile(
    studentId: string,
    input: {
      fullName?: string;
      displayName?: string;
      phone?: string;
      city?: string;
      college?: string;
      degree?: string;
      preferredMode?: string;
      avatarUrl?: string;
    },
  ) {
    const updated = await this.prisma.student.update({
      where: { id: studentId },
      data: {
        ...(input.fullName !== undefined ? { fullName: input.fullName.trim() } : {}),
        ...(input.displayName !== undefined ? { displayName: input.displayName?.trim() || null } : {}),
        ...(input.phone !== undefined ? { phone: input.phone?.trim() || null } : {}),
        ...(input.city !== undefined ? { city: input.city?.trim() || null } : {}),
        ...(input.college !== undefined ? { collegeName: input.college?.trim() || null } : {}),
        ...(input.degree !== undefined ? { qualification: input.degree?.trim() || null } : {}),
        ...(input.preferredMode !== undefined ? { preferredMode: input.preferredMode } : {}),
        ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl?.trim() || null } : {}),
      },
    });
    return { student: this.sanitizeStudent(updated) };
  }

  async changePassword(
    studentId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const student = await this.prisma.student.findUnique({
      where: { id: studentId },
    });
    if (!student) throw new NotFoundException("Student not found");

    if (student.passwordHash) {
      const valid = await argon2.verify(student.passwordHash, currentPassword);
      if (!valid) {
        throw new UnauthorizedException("Current password is incorrect");
      }
    }

    const passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });
    await this.prisma.student.update({
      where: { id: studentId },
      data: { passwordHash },
    });
    return { ok: true, message: "Password updated successfully." };
  }

  async enroll(
    studentId: string,
    input: { courseId?: string; courseSlug?: string; batchId?: string; notes?: string },
  ) {
    this.ensureDbReady();
    const course = input.courseId
      ? await this.prisma.course.findUnique({ where: { id: input.courseId } })
      : input.courseSlug
        ? await this.prisma.course.findUnique({ where: { slug: input.courseSlug } })
        : null;

    if (!course || course.status !== "PUBLISHED" || course.deletedAt) {
      throw new NotFoundException("Course is not available for enrollment");
    }

    const existing = await this.prisma.enrollment.findFirst({
      where: {
        studentId,
        courseId: course.id,
        status: { in: ["REGISTERED", "UPCOMING", "ACTIVE", "COMPLETED"] },
      },
      include: { course: true, batch: true },
    });

    if (existing) {
      return {
        alreadyEnrolled: true,
        enrollment: existing,
        message: `You are already registered for ${course.title}.`,
      };
    }

    let selectedBatchId: string | null = input.batchId || null;
    let selectedBatchCode: string | null = null;
    let startingDate: Date | null = course.startDate;

    if (selectedBatchId) {
      const batch = await this.prisma.courseBatch.findUnique({
        where: { id: selectedBatchId },
        include: { _count: { select: { enrollments: true } } },
      });
      if (!batch || batch.courseId !== course.id) {
        throw new BadRequestException("Selected batch does not belong to this course");
      }
      if (batch._count.enrollments >= batch.capacity) {
        throw new ConflictException("Selected batch is currently full");
      }
      selectedBatchCode = batch.batchCode;
      startingDate = batch.startDate || startingDate;
    } else {
      const openBatch = await this.prisma.courseBatch.findFirst({
        where: {
          courseId: course.id,
          status: { in: ["UPCOMING", "OPEN", "ACTIVE"] },
        },
        orderBy: { startDate: "asc" },
      });
      if (openBatch) {
        selectedBatchId = openBatch.id;
        selectedBatchCode = openBatch.batchCode;
        startingDate = openBatch.startDate || startingDate;
      }
    }

    const enrollment = await this.prisma.enrollment.create({
      data: {
        studentId,
        courseId: course.id,
        batchId: selectedBatchId,
        batchCode: selectedBatchCode,
        status: selectedBatchId ? "ACTIVE" : "REGISTERED",
        startingDate,
        notes: input.notes?.trim() || null,
      },
      include: {
        course: true,
        batch: true,
      },
    });

    await this.prisma.notification.create({
      data: {
        recipientType: "STUDENT",
        recipientId: studentId,
        title: `Course Registration Confirmed: ${course.title}`,
        message: selectedBatchId
          ? `You have been enrolled in ${course.title} (${selectedBatchCode}). Check your batch schedule in My Courses.`
          : `Your registration for ${course.title} is confirmed and awaiting batch assignment.`,
        category: "SUCCESS",
        link: "/student/courses",
      },
    });

    await this.prisma.notification.create({
      data: {
        recipientType: "ADMIN",
        title: `New Student Course Registration`,
        message: `A student registered for ${course.title}.`,
        category: "INFO",
        link: "/admin/students",
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorRole: "STUDENT",
        action: "STUDENT_ENROLLED",
        entityType: "Enrollment",
        entityId: enrollment.id,
        metadata: { studentId, courseId: course.id, batchId: selectedBatchId },
      },
    });

    return {
      alreadyEnrolled: false,
      enrollment,
      message: `Successfully registered for ${course.title}.`,
    };
  }

  async getCourses(studentId: string) {
    const enrollments = await this.prisma.enrollment.findMany({
      where: { studentId },
      orderBy: { enrolledAt: "desc" },
      include: {
        course: {
          include: {
            category: true,
            modules: { orderBy: { moduleNumber: "asc" } },
            mentorAssignments: {
              include: {
                mentor: {
                  select: {
                    id: true,
                    fullName: true,
                    designation: true,
                    specialization: true,
                    photoUrl: true,
                  },
                },
              },
            },
          },
        },
        batch: {
          include: {
            mentor: {
              select: {
                id: true,
                fullName: true,
                designation: true,
                specialization: true,
                photoUrl: true,
              },
            },
          },
        },
      },
    });

    const certificates = await this.prisma.certificate.findMany({
      where: { studentId },
      select: {
        id: true,
        certificateId: true,
        courseId: true,
        status: true,
        issueDate: true,
      },
    });

    return {
      enrollments: enrollments.map((e) => ({
        ...e,
        certificate:
          certificates.find((c) => c.courseId === e.courseId) || null,
      })),
    };
  }

  async getCourseDetail(studentId: string, courseId: string) {
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        studentId,
        OR: [{ courseId }, { course: { slug: courseId } }],
      },
      include: {
        course: {
          include: {
            category: true,
            modules: { orderBy: { moduleNumber: "asc" } },
            mentorAssignments: {
              include: { mentor: true },
            },
          },
        },
        batch: {
          include: { mentor: true },
        },
      },
    });

    if (!enrollment) {
      throw new NotFoundException("Course enrollment not found");
    }

    const certificate = await this.prisma.certificate.findFirst({
      where: { studentId, courseId: enrollment.courseId },
    });

    return { enrollment, certificate };
  }

  async getCertificates(studentId: string) {
    const certificates = await this.prisma.certificate.findMany({
      where: { studentId },
      orderBy: { issueDate: "desc" },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            durationHours: true,
            category: { select: { name: true } },
          },
        },
      },
    });

    return { certificates };
  }

  async getCertificatePdf(studentId: string, certificateId: string) {
    const cert = await this.prisma.certificate.findFirst({
      where: {
        studentId,
        OR: [{ id: certificateId }, { certificateId }],
      },
      include: {
        student: true,
        course: true,
      },
    });

    if (!cert) {
      throw new NotFoundException("Certificate not found for this student");
    }

    const verifyUrl = `${process.env.PUBLIC_WEB_URL || "https://vlearnin.web.app"}/verify-certificate/${cert.certificateId}`;
    const buffer = await this.pdfService.generateCertificatePdf({
      certificateId: cert.certificateId,
      recipientName: cert.recipientName || cert.student.fullName,
      programmeTitle: cert.programmeTitle || cert.course.title,
      programmeDuration: cert.programmeDuration || `${cert.course.durationHours} Hours`,
      capstoneStatus: cert.capstoneStatus || "Completed & Evaluated",
      grade: cert.grade,
      issueDate: cert.issueDate,
      verificationUrl: verifyUrl,
    });

    return { cert, buffer };
  }

  async getNotifications(studentId: string) {
    const notifications = await this.prisma.notification.findMany({
      where: { recipientType: "STUDENT", recipientId: studentId },
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    return { notifications };
  }

  async markNotificationRead(studentId: string, id: string) {
    await this.prisma.notification.updateMany({
      where: { id, recipientId: studentId, recipientType: "STUDENT" },
      data: { isRead: true },
    });
    return { ok: true };
  }

  async markAllNotificationsRead(studentId: string) {
    await this.prisma.notification.updateMany({
      where: { recipientId: studentId, recipientType: "STUDENT", isRead: false },
      data: { isRead: true },
    });
    return { ok: true };
  }
}
