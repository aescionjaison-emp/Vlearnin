import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { Request } from "express";
import * as argon2 from "argon2";
import { PrismaService } from "../prisma/prisma.service";
import { AdminAuthGuard } from "../auth/auth.guard";
import { RequirePermissions } from "../auth/rbac";

type AuthedRequest = Request & {
  adminUser: { id: string; email: string; name: string; role: string };
};

@Controller("admin")
@UseGuards(AdminAuthGuard)
export class AdminApprovalsController {
  constructor(private readonly prisma: PrismaService) {}

  private async audit(
    req: AuthedRequest,
    action: string,
    entityType: string,
    entityId?: string,
    metadata?: any,
  ) {
    await this.prisma.auditLog.create({
      data: {
        actorId: req.adminUser.id,
        actorEmail: req.adminUser.email,
        actorRole: req.adminUser.role,
        action,
        entityType,
        entityId: entityId || null,
        metadata: metadata || undefined,
        ipAddress: req.ip || null,
      },
    });
  }

  // ---- CREATORS MANAGEMENT ----
  @Get("creators")
  @RequirePermissions("COURSES_READ")
  async listCreators() {
    const creators = await this.prisma.creator.findMany({
      where: { deletedAt: null },
      include: {
        courses: {
          select: { id: true, title: true, status: true, approvalStatus: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return {
      creators: creators.map(({ passwordHash: _p, ...c }) => c),
    };
  }

  @Post("creators")
  @RequirePermissions("ACCESS_MANAGE")
  async createCreator(@Body() body: any, @Req() req: AuthedRequest) {
    if (!body.email || !body.fullName) {
      throw new BadRequestException("Full name and email are required");
    }
    const email = String(body.email).trim().toLowerCase();
    const exists = await this.prisma.creator.findUnique({ where: { email } });
    if (exists) throw new ConflictException("Creator email already exists");

    const passwordHash = body.password
      ? await argon2.hash(String(body.password), { type: argon2.argon2id })
      : null;

    const creator = await this.prisma.creator.create({
      data: {
        creatorCode: `VLN-CRT-${Math.floor(1000 + Math.random() * 9000)}`,
        fullName: String(body.fullName).trim(),
        email,
        phone: body.phone || null,
        designation: body.designation || "Subject Matter Expert",
        qualification: body.qualification || null,
        expertise: body.expertise || "Applied Certification",
        bio: body.bio || null,
        passwordHash,
        accountStatus: "ACTIVE",
        approvalStatus: "ACTIVE",
        invitedById: req.adminUser.id,
      },
    });

    await this.audit(req, "CREATOR_CREATED", "Creator", creator.id, { email });
    const { passwordHash: _p, ...safe } = creator;
    return { creator: safe };
  }

  @Post("creators/:id/approve")
  @HttpCode(HttpStatus.OK)
  @RequirePermissions("COURSES_WRITE")
  async approveCreator(@Param("id") id: string, @Req() req: AuthedRequest) {
    const creator = await this.prisma.creator.update({
      where: { id },
      data: { accountStatus: "ACTIVE", approvalStatus: "ACTIVE" },
    });
    await this.prisma.notification.create({
      data: {
        recipientType: "CREATOR",
        recipientId: id,
        title: "Creator Account Approved",
        message: "Your VLearnin Creator Studio account is now active. You can create and submit courses.",
        category: "SUCCESS",
        link: "/creator/dashboard",
      },
    });
    await this.audit(req, "CREATOR_APPROVED", "Creator", id);
    const { passwordHash: _p, ...safe } = creator;
    return { creator: safe };
  }

  @Post("creators/:id/reject")
  @HttpCode(HttpStatus.OK)
  @RequirePermissions("COURSES_WRITE")
  async rejectCreator(@Param("id") id: string, @Req() req: AuthedRequest) {
    const creator = await this.prisma.creator.update({
      where: { id },
      data: { accountStatus: "SUSPENDED", approvalStatus: "REJECTED" },
    });
    await this.audit(req, "CREATOR_REJECTED", "Creator", id);
    const { passwordHash: _p, ...safe } = creator;
    return { creator: safe };
  }

  @Post("creators/:id/suspend")
  @HttpCode(HttpStatus.OK)
  @RequirePermissions("COURSES_WRITE")
  async suspendCreator(@Param("id") id: string, @Req() req: AuthedRequest) {
    const creator = await this.prisma.creator.update({
      where: { id },
      data: { accountStatus: "SUSPENDED", approvalStatus: "SUSPENDED" },
    });
    await this.prisma.creatorSession.updateMany({
      where: { creatorId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.audit(req, "CREATOR_SUSPENDED", "Creator", id);
    const { passwordHash: _p, ...safe } = creator;
    return { creator: safe };
  }

  // ---- COURSE APPROVALS CENTER ----
  @Get("approvals")
  @RequirePermissions("COURSES_READ")
  async listApprovals() {
    const submissions = await this.prisma.courseSubmission.findMany({
      where: { status: { not: "REJECTED" } },
      include: {
        creator: {
          select: { id: true, fullName: true, email: true, designation: true, photoUrl: true },
        },
        course: {
          include: {
            category: true,
            modules: {
              orderBy: { moduleNumber: "asc" },
              include: { lessons: { orderBy: { lessonNumber: "asc" } } },
            },
          },
        },
        feedbackItems: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { submittedAt: "desc" },
    });
    return { submissions };
  }

  @Post("approvals/:submissionId/request-changes")
  @HttpCode(HttpStatus.OK)
  @RequirePermissions("COURSES_WRITE")
  async requestChanges(
    @Param("submissionId") submissionId: string,
    @Body()
    body: {
      summary: string;
      targetType?: string;
      targetId?: string;
      comment?: string;
    },
    @Req() req: AuthedRequest,
  ) {
    const sub = await this.prisma.courseSubmission.findUnique({
      where: { id: submissionId },
      include: { course: true },
    });
    if (!sub) throw new NotFoundException("Submission not found");

    await this.prisma.courseSubmission.update({
      where: { id: submissionId },
      data: {
        status: "CHANGES_REQUESTED",
        reviewedById: req.adminUser.id,
        reviewedAt: new Date(),
        adminSummary: body.summary,
      },
    });

    await this.prisma.course.update({
      where: { id: sub.courseId },
      data: { approvalStatus: "CHANGES_REQUESTED" },
    });

    await this.prisma.courseReviewFeedback.create({
      data: {
        submissionId,
        courseId: sub.courseId,
        targetType: body.targetType || "COURSE",
        targetId: body.targetId || null,
        severity: "CHANGES_REQUESTED",
        comment: body.comment || body.summary,
      },
    });

    await this.prisma.notification.create({
      data: {
        recipientType: "CREATOR",
        recipientId: sub.creatorId,
        title: `Changes Requested: ${sub.course.title}`,
        message: body.summary,
        category: "WARNING",
        link: "/creator/feedback",
      },
    });

    await this.audit(req, "COURSE_CHANGES_REQUESTED", "CourseSubmission", submissionId);
    return { ok: true };
  }

  @Post("approvals/:submissionId/approve")
  @HttpCode(HttpStatus.OK)
  @RequirePermissions("COURSES_WRITE")
  async approveSubmission(
    @Param("submissionId") submissionId: string,
    @Body() body: { publishNow?: boolean },
    @Req() req: AuthedRequest,
  ) {
    const sub = await this.prisma.courseSubmission.findUnique({
      where: { id: submissionId },
      include: { course: true },
    });
    if (!sub) throw new NotFoundException("Submission not found");

    const nextApprovalStatus = body?.publishNow ? "PUBLISHED" : "APPROVED";

    await this.prisma.courseSubmission.update({
      where: { id: submissionId },
      data: {
        status: nextApprovalStatus,
        reviewedById: req.adminUser.id,
        reviewedAt: new Date(),
        adminSummary: body?.publishNow ? "Approved & Published" : "Approved",
      },
    });

    await this.prisma.course.update({
      where: { id: sub.courseId },
      data: {
        approvalStatus: nextApprovalStatus,
        ...(body?.publishNow ? { status: "PUBLISHED" } : {}),
      },
    });

    await this.prisma.notification.create({
      data: {
        recipientType: "CREATOR",
        recipientId: sub.creatorId,
        title: body?.publishNow
          ? `Course Published: ${sub.course.title}`
          : `Course Approved: ${sub.course.title}`,
        message: body?.publishNow
          ? "Your course is now live in the VLearnin public catalogue."
          : "Your course has been approved by the academic board.",
        category: "SUCCESS",
        link: "/creator/submissions",
      },
    });

    await this.audit(req, "COURSE_APPROVED", "CourseSubmission", submissionId, {
      published: Boolean(body?.publishNow),
    });
    return { ok: true };
  }

  @Post("approvals/:submissionId/reject")
  @HttpCode(HttpStatus.OK)
  @RequirePermissions("COURSES_WRITE")
  async rejectSubmission(
    @Param("submissionId") submissionId: string,
    @Body() body: { summary?: string },
    @Req() req: AuthedRequest,
  ) {
    const sub = await this.prisma.courseSubmission.findUnique({
      where: { id: submissionId },
      include: { course: true },
    });
    if (!sub) throw new NotFoundException("Submission not found");

    await this.prisma.courseSubmission.update({
      where: { id: submissionId },
      data: {
        status: "REJECTED",
        reviewedById: req.adminUser.id,
        reviewedAt: new Date(),
        adminSummary: body?.summary || "Rejected",
      },
    });

    await this.prisma.course.update({
      where: { id: sub.courseId },
      data: { approvalStatus: "REJECTED" },
    });

    await this.audit(req, "COURSE_REJECTED", "CourseSubmission", submissionId);
    return { ok: true };
  }
}
