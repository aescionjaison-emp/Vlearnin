import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { Request, Response } from "express";
import { Throttle } from "@nestjs/throttler";
import { z } from "zod";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { StudentAuthGuard } from "./student.guard";
import {
  STUDENT_CSRF_COOKIE_NAME,
  STUDENT_SESSION_COOKIE_NAME,
  StudentService,
} from "./student.service";

const StudentRegisterSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email address is required").max(160),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  phone: z.string().trim().max(30).optional(),
  college: z.string().trim().max(160).optional(),
  degree: z.string().trim().max(80).optional(),
  graduationYear: z.string().trim().max(16).optional(),
});

const StudentLoginSchema = z.object({
  email: z.string().trim().email("Valid email address is required"),
  password: z.string().min(1, "Password is required"),
});

const GoogleLoginSchema = z.object({
  idToken: z.string().min(10, "Google ID token is required"),
});

const ForgotPasswordSchema = z.object({
  email: z.string().trim().email("Valid email address is required"),
});

const ResetPasswordSchema = z.object({
  token: z.string().min(10),
  newPassword: z.string().min(8, "Password must be at least 8 characters").max(128),
});

const VerifyEmailSchema = z.object({
  token: z.string().min(10),
});

const UpdateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  displayName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  city: z.string().trim().max(100).optional(),
  college: z.string().trim().max(160).optional(),
  degree: z.string().trim().max(80).optional(),
  preferredMode: z.string().trim().max(80).optional(),
  avatarUrl: z.string().trim().max(500).optional(),
});

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

const EnrollSchema = z.object({
  courseId: z.string().optional(),
  courseSlug: z.string().optional(),
  batchId: z.string().optional(),
  notes: z.string().max(400).optional(),
});

@Controller("student")
export class StudentController {
  constructor(private readonly studentService: StudentService) {}

  private setCookies(
    res: Response,
    rawToken: string,
    csrfToken: string,
    expiresAt: Date,
  ) {
    const isProd = process.env.NODE_ENV === "production";
    res.cookie(STUDENT_SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      expires: expiresAt,
      path: "/",
    });
    res.cookie(STUDENT_CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      secure: isProd,
      sameSite: "lax",
      expires: expiresAt,
      path: "/",
    });
  }

  @Post("auth/register")
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async register(
    @Body(new ZodValidationPipe(StudentRegisterSchema))
    body: z.infer<typeof StudentRegisterSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.studentService.register(
      body,
      req.ip,
      req.headers["user-agent"],
    );
    this.setCookies(res, result.rawToken, result.csrfToken, result.expiresAt);
    return { student: result.student, csrfToken: result.csrfToken };
  }

  @Post("auth/login")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 12, ttl: 60000 } })
  async login(
    @Body(new ZodValidationPipe(StudentLoginSchema))
    body: z.infer<typeof StudentLoginSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.studentService.login(
      body.email,
      body.password,
      req.ip,
      req.headers["user-agent"],
    );
    this.setCookies(res, result.rawToken, result.csrfToken, result.expiresAt);
    return { student: result.student, csrfToken: result.csrfToken };
  }

  @Post("auth/google")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 12, ttl: 60000 } })
  async googleLogin(
    @Body(new ZodValidationPipe(GoogleLoginSchema))
    body: z.infer<typeof GoogleLoginSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.studentService.googleLogin(
      body.idToken,
      req.ip,
      req.headers["user-agent"],
    );
    this.setCookies(res, result.rawToken, result.csrfToken, result.expiresAt);
    return { student: result.student, csrfToken: result.csrfToken };
  }

  @Post("auth/forgot-password")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 6, ttl: 60000 } })
  async forgotPassword(
    @Body(new ZodValidationPipe(ForgotPasswordSchema))
    body: z.infer<typeof ForgotPasswordSchema>,
  ) {
    return this.studentService.forgotPassword(body.email);
  }

  @Post("auth/reset-password")
  @HttpCode(HttpStatus.OK)
  async resetPassword(
    @Body(new ZodValidationPipe(ResetPasswordSchema))
    body: z.infer<typeof ResetPasswordSchema>,
  ) {
    return this.studentService.resetPassword(body.token, body.newPassword);
  }

  @Post("auth/verify-email")
  @HttpCode(HttpStatus.OK)
  async verifyEmail(
    @Body(new ZodValidationPipe(VerifyEmailSchema))
    body: z.infer<typeof VerifyEmailSchema>,
  ) {
    return this.studentService.verifyEmail(body.token);
  }

  @Post("auth/logout")
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const rawToken = req.cookies?.[STUDENT_SESSION_COOKIE_NAME];
    if (rawToken) {
      await this.studentService.logout(rawToken);
    }
    res.clearCookie(STUDENT_SESSION_COOKIE_NAME, { path: "/" });
    res.clearCookie(STUDENT_CSRF_COOKIE_NAME, { path: "/" });
    return { ok: true };
  }

  @Get("me")
  @UseGuards(StudentAuthGuard)
  async me(@Req() req: Request & { studentUser: { id: string } }) {
    return this.studentService.getMe(req.studentUser.id);
  }

  @Patch("profile")
  @UseGuards(StudentAuthGuard)
  async updateProfile(
    @Req() req: Request & { studentUser: { id: string } },
    @Body(new ZodValidationPipe(UpdateProfileSchema))
    body: z.infer<typeof UpdateProfileSchema>,
  ) {
    return this.studentService.updateProfile(req.studentUser.id, body);
  }

  @Post("change-password")
  @HttpCode(HttpStatus.OK)
  @UseGuards(StudentAuthGuard)
  async changePassword(
    @Req() req: Request & { studentUser: { id: string } },
    @Body(new ZodValidationPipe(ChangePasswordSchema))
    body: z.infer<typeof ChangePasswordSchema>,
  ) {
    return this.studentService.changePassword(
      req.studentUser.id,
      body.currentPassword,
      body.newPassword,
    );
  }

  @Post("enroll")
  @UseGuards(StudentAuthGuard)
  async enroll(
    @Req() req: Request & { studentUser: { id: string } },
    @Body(new ZodValidationPipe(EnrollSchema))
    body: z.infer<typeof EnrollSchema>,
  ) {
    return this.studentService.enroll(req.studentUser.id, body);
  }

  @Get("courses")
  @UseGuards(StudentAuthGuard)
  async getCourses(@Req() req: Request & { studentUser: { id: string } }) {
    return this.studentService.getCourses(req.studentUser.id);
  }

  @Get("courses/:courseId")
  @UseGuards(StudentAuthGuard)
  async getCourseDetail(
    @Req() req: Request & { studentUser: { id: string } },
    @Param("courseId") courseId: string,
  ) {
    return this.studentService.getCourseDetail(req.studentUser.id, courseId);
  }

  @Get("certificates")
  @UseGuards(StudentAuthGuard)
  async getCertificates(@Req() req: Request & { studentUser: { id: string } }) {
    return this.studentService.getCertificates(req.studentUser.id);
  }

  @Get("certificates/:certificateId/pdf")
  @UseGuards(StudentAuthGuard)
  async downloadCertificatePdf(
    @Req() req: Request & { studentUser: { id: string } },
    @Param("certificateId") certificateId: string,
    @Res() res: Response,
  ) {
    const { cert, buffer } = await this.studentService.getCertificatePdf(
      req.studentUser.id,
      certificateId,
    );
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="VLearnin-Certificate-${cert.certificateId}.pdf"`,
    );
    res.send(buffer);
  }

  @Get("notifications")
  @UseGuards(StudentAuthGuard)
  async getNotifications(@Req() req: Request & { studentUser: { id: string } }) {
    return this.studentService.getNotifications(req.studentUser.id);
  }

  @Patch("notifications/:id/read")
  @UseGuards(StudentAuthGuard)
  async markRead(
    @Req() req: Request & { studentUser: { id: string } },
    @Param("id") id: string,
  ) {
    return this.studentService.markNotificationRead(req.studentUser.id, id);
  }

  @Post("notifications/read-all")
  @HttpCode(HttpStatus.OK)
  @UseGuards(StudentAuthGuard)
  async markAllRead(@Req() req: Request & { studentUser: { id: string } }) {
    return this.studentService.markAllNotificationsRead(req.studentUser.id);
  }
}
