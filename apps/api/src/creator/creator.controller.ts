import {
  Body,
  Controller,
  Delete,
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
import { PrismaService } from "../prisma/prisma.service";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { CreatorAuthGuard } from "./creator.guard";
import {
  CREATOR_CSRF_COOKIE_NAME,
  CREATOR_SESSION_COOKIE_NAME,
  CreatorService,
} from "./creator.service";

const ApplySchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(30).optional(),
  designation: z.string().trim().min(2).max(120),
  qualification: z.string().trim().max(120).optional(),
  experienceYears: z.string().trim().max(40).optional(),
  expertise: z.string().trim().min(2).max(200),
  bio: z.string().trim().max(1000).optional(),
  portfolioUrl: z.string().trim().max(300).optional(),
});

const LoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

@Controller("creator")
export class CreatorController {
  constructor(
    private readonly creatorService: CreatorService,
    private readonly prisma: PrismaService,
  ) {}

  private setCookies(
    res: Response,
    rawToken: string,
    csrfToken: string,
    expiresAt: Date,
  ) {
    const isProd = process.env.NODE_ENV === "production";
    res.cookie(CREATOR_SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      expires: expiresAt,
      path: "/",
    });
    res.cookie(CREATOR_CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      secure: isProd,
      sameSite: "lax",
      expires: expiresAt,
      path: "/",
    });
  }

  @Post("auth/apply")
  @Throttle({ default: { limit: 6, ttl: 60000 } })
  async apply(
    @Body(new ZodValidationPipe(ApplySchema)) body: z.infer<typeof ApplySchema>,
  ) {
    return this.creatorService.apply(body);
  }

  @Post("auth/login")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 12, ttl: 60000 } })
  async login(
    @Body(new ZodValidationPipe(LoginSchema)) body: z.infer<typeof LoginSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.creatorService.login(
      body.email,
      body.password,
      req.ip,
      req.headers["user-agent"],
    );
    this.setCookies(res, result.rawToken, result.csrfToken, result.expiresAt);
    return { creator: result.creator, csrfToken: result.csrfToken };
  }

  @Post("auth/logout")
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const rawToken = req.cookies?.[CREATOR_SESSION_COOKIE_NAME];
    if (rawToken) await this.creatorService.logout(rawToken);
    res.clearCookie(CREATOR_SESSION_COOKIE_NAME, { path: "/" });
    res.clearCookie(CREATOR_CSRF_COOKIE_NAME, { path: "/" });
    return { ok: true };
  }

  @Get("me")
  @UseGuards(CreatorAuthGuard)
  async me(@Req() req: Request & { creatorUser: { id: string } }) {
    return this.creatorService.getDashboard(req.creatorUser.id);
  }

  @Get("dashboard")
  @UseGuards(CreatorAuthGuard)
  async dashboard(@Req() req: Request & { creatorUser: { id: string } }) {
    return this.creatorService.getDashboard(req.creatorUser.id);
  }

  @Get("categories")
  @UseGuards(CreatorAuthGuard)
  async categories() {
    const categories = await this.prisma.courseCategory.findMany({
      where: { deletedAt: null },
      orderBy: { displayOrder: "asc" },
    });
    return { categories };
  }

  @Post("courses")
  @UseGuards(CreatorAuthGuard)
  async createCourse(
    @Req() req: Request & { creatorUser: { id: string } },
    @Body() body: any,
  ) {
    return this.creatorService.createCourse(req.creatorUser.id, body);
  }

  @Patch("courses/:id")
  @UseGuards(CreatorAuthGuard)
  async updateCourse(
    @Req() req: Request & { creatorUser: { id: string } },
    @Param("id") id: string,
    @Body() body: any,
  ) {
    return this.creatorService.updateCourse(req.creatorUser.id, id, body);
  }

  @Post("courses/:id/modules")
  @UseGuards(CreatorAuthGuard)
  async addModule(
    @Req() req: Request & { creatorUser: { id: string } },
    @Param("id") id: string,
    @Body() body: any,
  ) {
    return this.creatorService.addModule(req.creatorUser.id, id, body);
  }

  @Post("modules/:moduleId/lessons")
  @UseGuards(CreatorAuthGuard)
  async addLesson(
    @Req() req: Request & { creatorUser: { id: string } },
    @Param("moduleId") moduleId: string,
    @Body() body: any,
  ) {
    return this.creatorService.addLesson(req.creatorUser.id, moduleId, body);
  }

  @Patch("lessons/:lessonId")
  @UseGuards(CreatorAuthGuard)
  async updateLesson(
    @Req() req: Request & { creatorUser: { id: string } },
    @Param("lessonId") lessonId: string,
    @Body() body: any,
  ) {
    return this.creatorService.updateLesson(req.creatorUser.id, lessonId, body);
  }

  @Delete("lessons/:lessonId")
  @UseGuards(CreatorAuthGuard)
  async deleteLesson(
    @Req() req: Request & { creatorUser: { id: string } },
    @Param("lessonId") lessonId: string,
  ) {
    return this.creatorService.deleteLesson(req.creatorUser.id, lessonId);
  }

  @Post("courses/:id/submit")
  @HttpCode(HttpStatus.OK)
  @UseGuards(CreatorAuthGuard)
  async submitCourse(
    @Req() req: Request & { creatorUser: { id: string } },
    @Param("id") id: string,
  ) {
    return this.creatorService.submitCourse(req.creatorUser.id, id);
  }

  @Post("feedback/:id/reply")
  @HttpCode(HttpStatus.OK)
  @UseGuards(CreatorAuthGuard)
  async replyFeedback(
    @Req() req: Request & { creatorUser: { id: string } },
    @Param("id") id: string,
    @Body() body: { reply: string },
  ) {
    return this.creatorService.replyFeedback(req.creatorUser.id, id, body.reply);
  }
}
