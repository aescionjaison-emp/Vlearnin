import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { Request, Response } from "express";
import { Throttle } from "@nestjs/throttler";
import { z } from "zod";
import { AdminLoginInput, AdminLoginSchema } from "@vlearnin/shared";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import {
  AuthService,
  CSRF_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from "./auth.service";
import { AdminAuthGuard } from "./auth.guard";
import { Permission } from "./rbac";

const OtpRequestSchema = z.object({
  email: z.string().email("Valid email address is required").max(160),
});

const OtpVerifySchema = z.object({
  email: z.string().email("Valid email address is required").max(160),
  otp: z.string().regex(/^\d{6}$/, "Verification code must be 6 digits"),
});

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private setSessionCookies(
    res: Response,
    rawToken: string,
    csrfToken: string,
    expiresAt: Date,
  ) {
    const isProd = process.env.NODE_ENV === "production";

    res.cookie(SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      expires: expiresAt,
      path: "/",
    });

    res.cookie(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      secure: isProd,
      sameSite: "lax",
      expires: expiresAt,
      path: "/",
    });
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async login(
    @Body(new ZodValidationPipe(AdminLoginSchema)) body: AdminLoginInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(
      body.email,
      body.password,
      req.ip,
      req.headers["user-agent"],
    );

    this.setSessionCookies(res, result.rawToken, result.csrfToken, result.expiresAt);

    return {
      user: result.user,
      csrfToken: result.csrfToken,
    };
  }

  @Post("admin/otp/request")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 8, ttl: 60000 } })
  async requestOtp(
    @Body(new ZodValidationPipe(OtpRequestSchema)) body: { email: string },
    @Req() req: Request,
  ) {
    return this.authService.requestAdminOtp(
      body.email,
      req.ip,
    );
  }

  @Post("admin/otp/verify")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async verifyOtp(
    @Body(new ZodValidationPipe(OtpVerifySchema))
    body: { email: string; otp: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.verifyAdminOtp(
      body.email,
      body.otp,
      req.ip,
      req.headers["user-agent"],
    );

    this.setSessionCookies(res, result.rawToken, result.csrfToken, result.expiresAt);

    return {
      user: result.user,
      csrfToken: result.csrfToken,
    };
  }

  @Post("logout")
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
    if (rawToken) {
      await this.authService.logout(rawToken, req.ip);
    }

    res.clearCookie(SESSION_COOKIE_NAME, { path: "/" });
    res.clearCookie(CSRF_COOKIE_NAME, { path: "/" });

    return { ok: true };
  }

  @Post("admin/logout")
  @HttpCode(HttpStatus.OK)
  async adminLogout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.logout(req, res);
  }

  @Get("me")
  @UseGuards(AdminAuthGuard)
  async me(
    @Req()
    req: Request & {
      adminUser?: {
        id: string;
        email: string;
        name: string;
        role: string;
        permissions: Permission[];
      };
    },
  ) {
    return {
      user: {
        id: req.adminUser?.id,
        email: req.adminUser?.email,
        name: req.adminUser?.name,
        role: req.adminUser?.role,
        permissions: req.adminUser?.permissions || [],
      },
    };
  }

  @Get("admin/me")
  @UseGuards(AdminAuthGuard)
  async adminMe(
    @Req()
    req: Request & {
      adminUser?: {
        id: string;
        email: string;
        name: string;
        role: string;
        permissions: Permission[];
      };
    },
  ) {
    return this.me(req);
  }
}
