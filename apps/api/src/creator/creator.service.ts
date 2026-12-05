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

export const CREATOR_SESSION_COOKIE_NAME = "vlearnin_creator_session";
export const CREATOR_CSRF_COOKIE_NAME = "vlearnin_creator_csrf";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

@Injectable()
export class CreatorService {
  constructor(private readonly prisma: PrismaService) {}

  private ensureDbReady() {
    if (!this.prisma.isConnected) {
      throw new UnauthorizedException("Database is not configured");
    }
  }

  private sanitizeCreator(c: any) {
    const { passwordHash: _p, ...safe } = c;
    return { ...safe, role: "CREATOR" as const };
  }

  async apply(input: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    designation: string;
    qualification?: string;
    experienceYears?: string;
    expertise: string;
    bio?: string;
    portfolioUrl?: string;
  }) {
    this.ensureDbReady();
    const email = input.email.trim().toLowerCase();
    const existing = await this.prisma.creator.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException("A creator application or account with this email already exists");
    }

    const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
    const creator = await this.prisma.creator.create({
      data: {
        creatorCode: `VLN-CRT-${Math.floor(1000 + Math.random() * 9000)}`,
        fullName: input.fullName.trim(),
        email,
        passwordHash,
        phone: input.phone?.trim() || null,
        designation: input.designation.trim(),
        qualification: input.qualification?.trim() || null,
        experienceYears: input.experienceYears?.trim() || null,
        expertise: input.expertise.trim(),
        bio: input.bio?.trim() || null,
        portfolioUrl: input.portfolioUrl?.trim() || null,
        accountStatus: "PENDING_VERIFICATION",
        approvalStatus: "APPLICATION_PENDING",
      },
    });

    await this.prisma.notification.create({
      data: {
        recipientType: "ADMIN",
        title: "New Creator Application",
        message: `${creator.fullName} (${creator.designation}) applied to join VLearnin Creator Studio.`,
        category: "INFO",
        link: "/admin/creators",
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorEmail: creator.email,
        actorRole: "CREATOR",
        action: "CREATOR_APPLICATION_SUBMITTED",
        entityType: "Creator",
        entityId: creator.id,
      },
    });

    return {
      ok: true,
      message:
        "Application submitted! An administrator will review and approve your Creator account.",
      creator: this.sanitizeCreator(creator),
    };
  }

  async login(email: string, password: string, ipAddress?: string, userAgent?: string) {
    this.ensureDbReady();
    const norm = email.trim().toLowerCase();
    const creator = await this.prisma.creator.findUnique({ where: { email: norm } });

    if (!creator || !creator.passwordHash) {
      throw new UnauthorizedException("Invalid creator email or password");
    }

    const valid = await argon2.verify(creator.passwordHash, password);
    if (!valid) {
      throw new UnauthorizedException("Invalid creator email or password");
    }

    if (creator.approvalStatus === "APPLICATION_PENDING" || creator.approvalStatus === "UNDER_REVIEW") {
      throw new ForbiddenException(
        "Your creator application is pending administrator approval.",
      );
    }
    if (creator.approvalStatus === "REJECTED" || creator.accountStatus === "SUSPENDED" || creator.accountStatus === "ARCHIVED") {
      throw new ForbiddenException(
        "Your creator account is suspended or not approved.",
      );
    }

    const rawToken = randomBytes(32).toString("hex");
    const csrfToken = randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.creatorSession.create({
      data: {
        creatorId: creator.id,
        tokenHash: hashToken(rawToken),
        csrfToken,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
        expiresAt,
      },
    });

    await this.prisma.creator.update({
      where: { id: creator.id },
      data: { lastLoginAt: new Date() },
    });

    return {
      rawToken,
      csrfToken,
      expiresAt,
      creator: this.sanitizeCreator(creator),
    };
  }

  async validateSession(rawToken: string) {
    if (!this.prisma.isConnected || !rawToken) return null;
    const session = await this.prisma.creatorSession.findUnique({
      where: { tokenHash: hashToken(rawToken) },
      include: { creator: true },
    });
    if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
    return session;
  }

  async logout(rawToken: string) {
    if (!this.prisma.isConnected || !rawToken) return;
    await this.prisma.creatorSession.updateMany({
      where: { tokenHash: hashToken(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async getDashboard(creatorId: string) {
    const [creator, courses, submissions, notifications] = await Promise.all([
      this.prisma.creator.findUnique({ where: { id: creatorId } }),
      this.prisma.course.findMany({
        where: { creatorId, deletedAt: null },
        include: {
          category: true,
          modules: { include: { lessons: true } },
          _count: { select: { enrollments: true } },
        },
        orderBy: { updatedAt: "desc" },
      }),
      this.prisma.courseSubmission.findMany({
        where: { creatorId },
        include: {
          course: { select: { id: true, title: true, imageUrl: true, slug: true } },
          feedbackItems: { orderBy: { createdAt: "desc" } },
        },
        orderBy: { submittedAt: "desc" },
        take: 15,
      }),
      this.prisma.notification.findMany({
        where: { recipientType: "CREATOR", recipientId: creatorId },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
    ]);

    if (!creator) throw new NotFoundException("Creator not found");

    const totalLessons = courses.reduce(
      (sum, c) => sum + c.modules.reduce((mSum, m) => mSum + m.lessons.length, 0),
      0,
    );
    const enrolledStudents = courses.reduce((sum, c) => sum + c._count.enrollments, 0);

    return {
      creator: this.sanitizeCreator(creator),
      stats: {
        myCourses: courses.length,
        draftCourses: courses.filter((c) => c.approvalStatus === "DRAFT").length,
        pendingApproval: courses.filter((c) =>
          ["SUBMITTED_FOR_REVIEW", "UNDER_REVIEW"].includes(c.approvalStatus),
        ).length,
        approvedCourses: courses.filter((c) => c.approvalStatus === "APPROVED").length,
        publishedCourses: courses.filter((c) => c.status === "PUBLISHED").length,
        changesRequested: courses.filter((c) => c.approvalStatus === "CHANGES_REQUESTED").length,
        totalLessons,
        enrolledStudents,
      },
      drafts: courses.filter((c) =>
        ["DRAFT", "CHANGES_REQUESTED"].includes(c.approvalStatus),
      ),
      courses,
      submissions,
      notifications,
    };
  }

  async createCourse(creatorId: string, body: any) {
    if (!body.title) throw new BadRequestException("Course title is required");
    const slug =
      (body.slug || body.title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") +
      "-" +
      Date.now().toString().slice(-4);

    let categoryId = body.categoryId;
    if (!categoryId) {
      const cat = await this.prisma.courseCategory.findFirst();
      if (!cat) throw new BadRequestException("No category found");
      categoryId = cat.id;
    }

    const course = await this.prisma.course.create({
      data: {
        slug,
        title: String(body.title).trim(),
        categoryId,
        creatorId,
        durationHours: Number(body.durationHours || 30),
        durationLabel: body.durationLabel || `${body.durationHours || 30} Hours`,
        idealFor: body.idealFor || "Undergraduate & Postgraduate Students",
        summary: body.summary || "",
        overview: body.overview || "",
        capstoneTitle: body.capstoneTitle || "Applied Capstone Project",
        capstoneDescription: body.capstoneDescription || "Practical capstone evaluation.",
        imageUrl: body.imageUrl || "/images/course-ai-commerce.jpg",
        promoVideoUrl: body.promoVideoUrl || null,
        status: "DRAFT",
        approvalStatus: "DRAFT",
      },
      include: { modules: { include: { lessons: true } }, category: true },
    });
    return { course };
  }

  async updateCourse(creatorId: string, courseId: string, body: any) {
    const existing = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!existing || existing.creatorId !== creatorId) {
      throw new ForbiddenException("You do not have permission to edit this course");
    }

    const updated = await this.prisma.course.update({
      where: { id: courseId },
      data: {
        ...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
        ...(body.categoryId !== undefined ? { categoryId: body.categoryId } : {}),
        ...(body.summary !== undefined ? { summary: body.summary } : {}),
        ...(body.overview !== undefined ? { overview: body.overview } : {}),
        ...(body.idealFor !== undefined ? { idealFor: body.idealFor } : {}),
        ...(body.durationHours !== undefined ? { durationHours: Number(body.durationHours) } : {}),
        ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
        ...(body.promoVideoUrl !== undefined ? { promoVideoUrl: body.promoVideoUrl } : {}),
      },
      include: { modules: { include: { lessons: true } }, category: true },
    });
    return { course: updated };
  }

  async addModule(creatorId: string, courseId: string, body: any) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: { modules: true },
    });
    if (!course || course.creatorId !== creatorId) {
      throw new ForbiddenException("Course access denied");
    }
    const nextNum = course.modules.length + 1;
    const mod = await this.prisma.courseModule.create({
      data: {
        courseId,
        moduleNumber: nextNum,
        title: String(body.title || `Module ${nextNum}`).trim(),
        summary: body.summary || "",
        durationHours: Number(body.durationHours || 6),
      },
      include: { lessons: true },
    });
    return { module: mod };
  }

  async addLesson(creatorId: string, moduleId: string, body: any) {
    const mod = await this.prisma.courseModule.findUnique({
      where: { id: moduleId },
      include: { course: true, lessons: true },
    });
    if (!mod || mod.course.creatorId !== creatorId) {
      throw new ForbiddenException("Module access denied");
    }
    const nextNum = mod.lessons.length + 1;
    const lesson = await this.prisma.courseLesson.create({
      data: {
        moduleId,
        lessonNumber: nextNum,
        title: String(body.title || `Lesson ${nextNum}`).trim(),
        lessonType: body.lessonType || "VIDEO",
        description: body.description || null,
        contentBody: body.contentBody || null,
        videoUrl: body.videoUrl || null,
        videoThumbnailUrl: body.videoThumbnailUrl || null,
        durationSeconds: Number(body.durationSeconds || 0),
        resourceUrl: body.resourceUrl || null,
        isFreePreview: Boolean(body.isFreePreview),
      },
    });
    return { lesson };
  }

  async updateLesson(creatorId: string, lessonId: string, body: any) {
    const lesson = await this.prisma.courseLesson.findUnique({
      where: { id: lessonId },
      include: { module: { include: { course: true } } },
    });
    if (!lesson || lesson.module.course.creatorId !== creatorId) {
      throw new ForbiddenException("Lesson access denied");
    }
    const updated = await this.prisma.courseLesson.update({
      where: { id: lessonId },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.lessonType !== undefined ? { lessonType: body.lessonType } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.contentBody !== undefined ? { contentBody: body.contentBody } : {}),
        ...(body.videoUrl !== undefined ? { videoUrl: body.videoUrl } : {}),
        ...(body.videoThumbnailUrl !== undefined
          ? { videoThumbnailUrl: body.videoThumbnailUrl }
          : {}),
        ...(body.durationSeconds !== undefined
          ? { durationSeconds: Number(body.durationSeconds) }
          : {}),
        ...(body.resourceUrl !== undefined ? { resourceUrl: body.resourceUrl } : {}),
      },
    });
    return { lesson: updated };
  }

  async deleteLesson(creatorId: string, lessonId: string) {
    const lesson = await this.prisma.courseLesson.findUnique({
      where: { id: lessonId },
      include: { module: { include: { course: true } } },
    });
    if (!lesson || lesson.module.course.creatorId !== creatorId) {
      throw new ForbiddenException("Lesson access denied");
    }
    await this.prisma.courseLesson.delete({ where: { id: lessonId } });
    return { ok: true };
  }

  async submitCourse(creatorId: string, courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        modules: {
          orderBy: { moduleNumber: "asc" },
          include: { lessons: { orderBy: { lessonNumber: "asc" } } },
        },
        submissions: true,
      },
    });
    if (!course || course.creatorId !== creatorId) {
      throw new ForbiddenException("Course access denied");
    }
    if (!course.title || course.modules.length === 0) {
      throw new BadRequestException("Course must have a title and at least one module before submission");
    }

    const versionNumber = course.submissions.length + 1;
    const submission = await this.prisma.courseSubmission.create({
      data: {
        courseId: course.id,
        creatorId,
        versionNumber,
        status: "SUBMITTED_FOR_REVIEW",
        snapshotJson: {
          title: course.title,
          summary: course.summary,
          overview: course.overview,
          imageUrl: course.imageUrl,
          modules: course.modules,
        } as any,
      },
    });

    await this.prisma.course.update({
      where: { id: course.id },
      data: { approvalStatus: "SUBMITTED_FOR_REVIEW" },
    });

    await this.prisma.notification.create({
      data: {
        recipientType: "ADMIN",
        title: `Course Submitted for Approval: ${course.title}`,
        message: `Version v${versionNumber} has been submitted for review.`,
        category: "INFO",
        link: "/admin/approvals",
      },
    });

    return { submission };
  }

  async replyFeedback(creatorId: string, feedbackId: string, reply: string) {
    const fb = await this.prisma.courseReviewFeedback.findUnique({
      where: { id: feedbackId },
      include: { course: true },
    });
    if (!fb || fb.course.creatorId !== creatorId) {
      throw new ForbiddenException("Feedback access denied");
    }
    const updated = await this.prisma.courseReviewFeedback.update({
      where: { id: feedbackId },
      data: { creatorReply: reply.trim(), isResolved: true },
    });
    return { feedback: updated };
  }
}
