import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { Request, Response } from "express";
import { z } from "zod";
import * as argon2 from "argon2";
import { PrismaService } from "../prisma/prisma.service";
import { AdminAuthGuard } from "../auth/auth.guard";
import { getEffectivePermissions, Permission, RequirePermissions } from "../auth/rbac";
import { AdminBackupService } from "./admin-backup.service";
import { AdminCertificatesService } from "./admin-certificates.service";
import { PdfService } from "../common/pdf.service";
import { ZodValidationPipe } from "../common/zod-validation.pipe";

type AuthedRequest = Request & {
  adminUser: {
    id: string;
    email: string;
    name: string;
    role: string;
    permissions: Permission[];
  };
};

const CreateStudentSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(30).optional(),
  college: z.string().trim().max(160).optional(),
  degree: z.string().trim().max(80).optional(),
  city: z.string().trim().max(80).optional(),
  password: z.string().min(8).max(128).optional(),
});

const CreateMentorSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(30).optional(),
  designation: z.string().trim().max(120).default("Industry Mentor"),
  specialization: z.string().trim().max(160).default("Applied Certification"),
  bio: z.string().trim().max(1000).optional(),
  photoUrl: z.string().trim().max(500).optional(),
  linkedinUrl: z.string().trim().max(300).optional(),
});

const CreateBatchSchema = z.object({
  courseId: z.string().min(1),
  batchCode: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  learningMode: z.string().trim().default("Classroom (Rajajinagar)"),
  schedule: z.string().trim().optional(),
  startDate: z.string().optional(),
  expectedEndDate: z.string().optional(),
  capacity: z.number().int().min(1).max(500).default(30),
  status: z.enum(["UPCOMING", "OPEN", "ACTIVE", "COMPLETED", "CANCELLED"]).default("UPCOMING"),
  mentorId: z.string().optional(),
});

@Controller("admin")
@UseGuards(AdminAuthGuard)
export class AdminPlatformController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly backupService: AdminBackupService,
    private readonly certService: AdminCertificatesService,
    private readonly pdfService: PdfService,
  ) {}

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

  // ---- ANALYTICS & DASHBOARD ----
  @Get("analytics")
  @RequirePermissions("DASHBOARD_VIEW")
  async analytics() {
    const [
      totalStudents,
      activeStudents,
      publishedCourses,
      totalCourses,
      totalBatches,
      activeEnrollments,
      totalMentors,
      activeCertificates,
      revokedCertificates,
      pendingEnquiries,
      recentAudit,
      unreadNotifications,
      coursesWithEnrollments,
      enrollments,
    ] = await Promise.all([
      this.prisma.student.count({ where: { deletedAt: null } }),
      this.prisma.student.count({ where: { accountStatus: "ACTIVE", deletedAt: null } }),
      this.prisma.course.count({ where: { status: "PUBLISHED", deletedAt: null } }),
      this.prisma.course.count({ where: { deletedAt: null } }),
      this.prisma.courseBatch.count(),
      this.prisma.enrollment.count({
        where: { status: { in: ["REGISTERED", "UPCOMING", "ACTIVE"] } },
      }),
      this.prisma.mentor.count({ where: { status: "ACTIVE", deletedAt: null } }),
      this.prisma.certificate.count({ where: { status: "ACTIVE" } }),
      this.prisma.certificate.count({ where: { status: "REVOKED" } }),
      this.prisma.studentEnquiry.count({ where: { status: "NEW", deletedAt: null } }),
      this.prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 12 }),
      this.prisma.notification.count({ where: { recipientType: "ADMIN", isRead: false } }),
      this.prisma.course.findMany({
        where: { deletedAt: null },
        select: { id: true, title: true, _count: { select: { enrollments: true } } },
        orderBy: { displayOrder: "asc" },
      }),
      this.prisma.enrollment.findMany({
        select: { enrolledAt: true, status: true },
        orderBy: { enrolledAt: "asc" },
      }),
    ]);

    const monthlyMap = new Map<string, number>();
    for (const e of enrollments) {
      const label = e.enrolledAt.toLocaleDateString("en-US", {
        month: "short",
        year: "2-digit",
      });
      monthlyMap.set(label, (monthlyMap.get(label) || 0) + 1);
    }

    return {
      metrics: {
        totalStudents,
        activeStudents,
        publishedCourses,
        totalCourses,
        totalBatches,
        activeEnrollments,
        totalMentors,
        activeCertificates,
        revokedCertificates,
        pendingEnquiries,
        unreadNotifications,
      },
      coursePopularity: coursesWithEnrollments.map((c) => ({
        courseId: c.id,
        title: c.title,
        enrollments: c._count.enrollments,
      })),
      enrollmentTrends: Array.from(monthlyMap.entries()).map(([month, count]) => ({
        month,
        count,
      })),
      recentActivity: recentAudit,
    };
  }

  // ---- STUDENTS & ENROLLMENTS ----
  @Get("students")
  @RequirePermissions("STUDENTS_READ")
  async listStudents(@Query("q") q?: string, @Query("status") status?: string) {
    const students = await this.prisma.student.findMany({
      where: {
        deletedAt: null,
        ...(status ? { accountStatus: status as any } : {}),
        ...(q
          ? {
              OR: [
                { fullName: { contains: q } },
                { email: { contains: q } },
                { studentCode: { contains: q } },
                { collegeName: { contains: q } },
              ],
            }
          : {}),
      },
      include: {
        enrollments: {
          include: {
            course: { select: { id: true, title: true, slug: true } },
            batch: { select: { id: true, name: true, batchCode: true } },
          },
        },
        _count: { select: { certificates: true, enrollments: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    return {
      students: students.map(
        ({ passwordHash, resetTokenHash, emailVerifyTokenHash, ...s }) => s,
      ),
    };
  }

  @Post("students")
  @RequirePermissions("STUDENTS_WRITE")
  async createStudent(
    @Body(new ZodValidationPipe(CreateStudentSchema))
    body: z.infer<typeof CreateStudentSchema>,
    @Req() req: AuthedRequest,
  ) {
    const email = body.email.toLowerCase();
    const exists = await this.prisma.student.findUnique({ where: { email } });
    if (exists) throw new ConflictException("Student email already exists");

    const passwordHash = body.password
      ? await argon2.hash(body.password, { type: argon2.argon2id })
      : null;

    const student = await this.prisma.student.create({
      data: {
        studentCode: `VLN-STU-${Math.floor(100000 + Math.random() * 900000)}`,
        fullName: body.fullName,
        email,
        phone: body.phone || null,
        collegeName: body.college || null,
        qualification: body.degree || null,
        city: body.city || null,
        passwordHash,
        accountStatus: "ACTIVE",
        emailVerified: true,
      },
    });

    await this.audit(req, "STUDENT_CREATED", "Student", student.id, { email });
    return { student };
  }

  @Patch("students/:id")
  @RequirePermissions("STUDENTS_WRITE")
  async updateStudent(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: AuthedRequest,
  ) {
    const student = await this.prisma.student.update({
      where: { id },
      data: {
        ...(body.fullName !== undefined ? { fullName: String(body.fullName).trim() } : {}),
        ...(body.phone !== undefined ? { phone: body.phone || null } : {}),
        ...(body.college !== undefined ? { collegeName: body.college || null } : {}),
        ...(body.collegeName !== undefined ? { collegeName: body.collegeName || null } : {}),
        ...(body.degree !== undefined ? { qualification: body.degree || null } : {}),
        ...(body.qualification !== undefined ? { qualification: body.qualification || null } : {}),
        ...(body.city !== undefined ? { city: body.city || null } : {}),
        ...(body.accountStatus !== undefined ? { accountStatus: body.accountStatus } : {}),
      },
    });
    await this.audit(req, "STUDENT_UPDATED", "Student", id);
    return { student };
  }

  @Post("students/:id/status")
  @HttpCode(HttpStatus.OK)
  @RequirePermissions("STUDENTS_WRITE")
  async setStudentStatus(
    @Param("id") id: string,
    @Body() body: { status: "ACTIVE" | "SUSPENDED" | "ARCHIVED" },
    @Req() req: AuthedRequest,
  ) {
    const student = await this.prisma.student.update({
      where: { id },
      data: { accountStatus: body.status },
    });
    await this.audit(req, "STUDENT_STATUS_CHANGED", "Student", id, { status: body.status });
    return { student };
  }

  @Post("students/:id/enroll")
  @RequirePermissions("STUDENTS_WRITE")
  async adminEnrollStudent(
    @Param("id") studentId: string,
    @Body() body: { courseId: string; batchId?: string; status?: string },
    @Req() req: AuthedRequest,
  ) {
    const enrollment = await this.prisma.enrollment.create({
      data: {
        studentId,
        courseId: body.courseId,
        batchId: body.batchId || null,
        status: (body.status as any) || "ACTIVE",
      },
      include: { course: true, batch: true },
    });
    await this.audit(req, "ADMIN_ENROLLED_STUDENT", "Enrollment", enrollment.id, {
      studentId,
      courseId: body.courseId,
    });
    return { enrollment };
  }

  @Patch("enrollments/:id")
  @RequirePermissions("STUDENTS_WRITE")
  async updateEnrollment(
    @Param("id") id: string,
    @Body() body: { status?: string; batchId?: string | null },
    @Req() req: AuthedRequest,
  ) {
    const enrollment = await this.prisma.enrollment.update({
      where: { id },
      data: {
        ...(body.status !== undefined ? { status: body.status as any } : {}),
        ...(body.batchId !== undefined ? { batchId: body.batchId } : {}),
      },
    });
    await this.audit(req, "ENROLLMENT_UPDATED", "Enrollment", id, body);
    return { enrollment };
  }

  // ---- COURSES FULL & BATCHES ----
  @Get("courses-full")
  @RequirePermissions("COURSES_READ")
  async listCoursesFull() {
    const courses = await this.prisma.course.findMany({
      where: { deletedAt: null },
      orderBy: { displayOrder: "asc" },
      include: {
        category: true,
        modules: { orderBy: { moduleNumber: "asc" } },
        batches: {
          include: {
            mentor: { select: { id: true, fullName: true } },
            _count: { select: { enrollments: true } },
          },
          orderBy: { startDate: "asc" },
        },
        mentorAssignments: { include: { mentor: true } },
        _count: { select: { enrollments: true, certificates: true } },
      },
    });
    return { courses };
  }

  @Post("courses-full")
  @RequirePermissions("COURSES_WRITE")
  async createCourseFull(@Body() body: any, @Req() req: AuthedRequest) {
    if (!body.title || !body.slug) {
      throw new BadRequestException("Course title and slug are required");
    }
    let categoryId = body.categoryId;
    if (!categoryId) {
      const defaultCat = await this.prisma.courseCategory.findFirst();
      if (!defaultCat) throw new BadRequestException("No course category found");
      categoryId = defaultCat.id;
    }

    const course = await this.prisma.course.create({
      data: {
        slug: String(body.slug).trim().toLowerCase(),
        title: String(body.title).trim(),
        categoryId,
        durationHours: Number(body.durationHours || 30),
        durationLabel: body.durationLabel || `${body.durationHours || 30} Hours`,
        idealFor: body.idealFor || "B.Com, BBA, BCA & MBA Students",
        summary: body.summary || "",
        overview: body.overview || "",
        capstoneTitle: body.capstoneTitle || "Applied Practical Capstone",
        capstoneDescription: body.capstoneDescription || "Hands-on industry capstone project.",
        feeDisplay: body.feeDisplay || "Contact Admissions",
        batchDetails: body.batchDetails || "Weekday & Weekend Batches",
        imageUrl: body.imageUrl || null,
        status: body.status || "PUBLISHED",
        modules: Array.isArray(body.modules)
          ? {
              create: body.modules.map((m: any, idx: number) => ({
                moduleNumber: idx + 1,
                title: m.title,
                summary: m.summary || m.description || "",
                durationHours: Number(m.durationHours || 6),
                topics: Array.isArray(m.topics) ? m.topics : [],
              })),
            }
          : undefined,
      },
      include: { modules: true, category: true },
    });
    await this.audit(req, "COURSE_CREATED", "Course", course.id, { slug: course.slug });
    return { course };
  }

  @Patch("courses-full/:id")
  @RequirePermissions("COURSES_WRITE")
  async updateCourseFull(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: AuthedRequest,
  ) {
    const course = await this.prisma.course.update({
      where: { id },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.categoryId !== undefined ? { categoryId: body.categoryId } : {}),
        ...(body.durationHours !== undefined ? { durationHours: Number(body.durationHours) } : {}),
        ...(body.summary !== undefined ? { summary: body.summary } : {}),
        ...(body.overview !== undefined ? { overview: body.overview } : {}),
        ...(body.idealFor !== undefined ? { idealFor: body.idealFor } : {}),
        ...(body.feeDisplay !== undefined ? { feeDisplay: body.feeDisplay } : {}),
        ...(body.batchDetails !== undefined ? { batchDetails: body.batchDetails } : {}),
        ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
      },
    });
    await this.audit(req, "COURSE_UPDATED", "Course", id);
    return { course };
  }

  @Post("courses-full/:id/duplicate")
  @RequirePermissions("COURSES_WRITE")
  async duplicateCourse(@Param("id") id: string, @Req() req: AuthedRequest) {
    const source = await this.prisma.course.findUnique({
      where: { id },
      include: { modules: true },
    });
    if (!source) throw new NotFoundException("Course not found");

    const suffix = Date.now().toString().slice(-4);
    const copy = await this.prisma.course.create({
      data: {
        slug: `${source.slug}-copy-${suffix}`,
        title: `${source.title} (Copy)`,
        categoryId: source.categoryId,
        durationHours: source.durationHours,
        durationLabel: source.durationLabel,
        summary: source.summary,
        overview: source.overview,
        idealFor: source.idealFor,
        capstoneTitle: source.capstoneTitle,
        capstoneDescription: source.capstoneDescription,
        feeDisplay: source.feeDisplay,
        batchDetails: source.batchDetails,
        imageUrl: source.imageUrl,
        status: "DRAFT",
        modules: {
          create: source.modules.map((m) => ({
            moduleNumber: m.moduleNumber,
            title: m.title,
            summary: m.summary,
            durationHours: m.durationHours,
            topics: m.topics as any,
          })),
        },
      },
    });
    await this.audit(req, "COURSE_DUPLICATED", "Course", copy.id, { sourceId: id });
    return { course: copy };
  }

  @Delete("courses-full/:id")
  @RequirePermissions("COURSES_WRITE")
  async archiveCourseFull(@Param("id") id: string, @Req() req: AuthedRequest) {
    await this.prisma.course.update({
      where: { id },
      data: { status: "ARCHIVED", deletedAt: new Date() },
    });
    await this.audit(req, "COURSE_ARCHIVED", "Course", id);
    return { ok: true };
  }

  @Get("batches")
  @RequirePermissions("COURSES_READ")
  async listBatches() {
    const batches = await this.prisma.courseBatch.findMany({
      include: {
        course: { select: { id: true, title: true, slug: true } },
        mentor: { select: { id: true, fullName: true } },
        _count: { select: { enrollments: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return { batches };
  }

  @Post("batches")
  @RequirePermissions("COURSES_WRITE")
  async createBatch(
    @Body(new ZodValidationPipe(CreateBatchSchema))
    body: z.infer<typeof CreateBatchSchema>,
    @Req() req: AuthedRequest,
  ) {
    const batch = await this.prisma.courseBatch.create({
      data: {
        courseId: body.courseId,
        batchCode: body.batchCode,
        name: body.name,
        learningMode: body.learningMode,
        schedule: body.schedule || null,
        startDate: body.startDate ? new Date(body.startDate) : null,
        expectedEndDate: body.expectedEndDate ? new Date(body.expectedEndDate) : null,
        capacity: body.capacity,
        status: body.status,
        mentorId: body.mentorId || null,
      },
      include: { course: true, mentor: true },
    });
    await this.audit(req, "BATCH_CREATED", "CourseBatch", batch.id);
    return { batch };
  }

  @Patch("batches/:id")
  @RequirePermissions("COURSES_WRITE")
  async updateBatch(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: AuthedRequest,
  ) {
    const batch = await this.prisma.courseBatch.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.learningMode !== undefined ? { learningMode: body.learningMode } : {}),
        ...(body.schedule !== undefined ? { schedule: body.schedule } : {}),
        ...(body.capacity !== undefined ? { capacity: Number(body.capacity) } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.mentorId !== undefined ? { mentorId: body.mentorId || null } : {}),
      },
    });
    await this.audit(req, "BATCH_UPDATED", "CourseBatch", id);
    return { batch };
  }

  @Delete("batches/:id")
  @RequirePermissions("COURSES_WRITE")
  async deleteBatch(@Param("id") id: string, @Req() req: AuthedRequest) {
    await this.prisma.courseBatch.delete({ where: { id } });
    await this.audit(req, "BATCH_DELETED", "CourseBatch", id);
    return { ok: true };
  }

  // ---- MENTORS ----
  @Get("mentors")
  @RequirePermissions("MENTORS_READ")
  async listMentors() {
    const mentors = await this.prisma.mentor.findMany({
      where: { deletedAt: null },
      include: {
        assignments: { include: { course: { select: { id: true, title: true } } } },
        _count: { select: { batches: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return { mentors };
  }

  @Post("mentors")
  @RequirePermissions("MENTORS_WRITE")
  async createMentor(
    @Body(new ZodValidationPipe(CreateMentorSchema))
    body: z.infer<typeof CreateMentorSchema>,
    @Req() req: AuthedRequest,
  ) {
    const mentor = await this.prisma.mentor.create({
      data: {
        mentorCode: `VLN-MNT-${Math.floor(1000 + Math.random() * 9000)}`,
        fullName: body.fullName,
        email: body.email.toLowerCase(),
        phone: body.phone || null,
        designation: body.designation,
        specialization: body.specialization,
        bio: body.bio || null,
        photoUrl: body.photoUrl || null,
        linkedinUrl: body.linkedinUrl || null,
      },
    });
    await this.audit(req, "MENTOR_CREATED", "Mentor", mentor.id);
    return { mentor };
  }

  @Patch("mentors/:id")
  @RequirePermissions("MENTORS_WRITE")
  async updateMentor(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: AuthedRequest,
  ) {
    const mentor = await this.prisma.mentor.update({
      where: { id },
      data: {
        ...(body.fullName !== undefined ? { fullName: body.fullName } : {}),
        ...(body.email !== undefined ? { email: body.email } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.designation !== undefined ? { designation: body.designation } : {}),
        ...(body.specialization !== undefined ? { specialization: body.specialization } : {}),
        ...(body.bio !== undefined ? { bio: body.bio } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
      },
    });
    await this.audit(req, "MENTOR_UPDATED", "Mentor", id);
    return { mentor };
  }

  @Post("mentors/:id/assign-course")
  @RequirePermissions("MENTORS_WRITE")
  async assignMentorCourse(
    @Param("id") mentorId: string,
    @Body() body: { courseId: string },
    @Req() req: AuthedRequest,
  ) {
    const link = await this.prisma.mentorAssignment.upsert({
      where: { mentorId_courseId: { mentorId, courseId: body.courseId } },
      create: { mentorId, courseId: body.courseId },
      update: {},
      include: { course: true },
    });
    await this.audit(req, "MENTOR_ASSIGNED_COURSE", "MentorAssignment", link.id);
    return { assignment: link };
  }

  @Delete("mentors/:id")
  @RequirePermissions("MENTORS_WRITE")
  async deleteMentor(@Param("id") id: string, @Req() req: AuthedRequest) {
    await this.prisma.mentor.update({
      where: { id },
      data: { status: "ARCHIVED", deletedAt: new Date() },
    });
    await this.audit(req, "MENTOR_ARCHIVED", "Mentor", id);
    return { ok: true };
  }

  // ---- VISUAL & MANUAL WEBSITE EDITOR ----
  @Get("editor/pages")
  @RequirePermissions("CONTENT_READ")
  async getEditorPages() {
    const [published, drafts, versions] = await Promise.all([
      this.prisma.siteContent.findMany({ orderBy: { key: "asc" } }),
      this.prisma.siteContentDraft.findMany({ orderBy: { updatedAt: "desc" } }),
      this.prisma.siteContentVersion.findMany({ orderBy: { createdAt: "desc" }, take: 25 }),
    ]);
    return { published, drafts, versions };
  }

  @Put("editor/draft")
  @RequirePermissions("CONTENT_WRITE")
  async saveEditorDraft(
    @Body() body: { pageKey: string; contentJson: any },
    @Req() req: AuthedRequest,
  ) {
    if (!body.pageKey || body.contentJson === undefined) {
      throw new BadRequestException("pageKey and contentJson are required");
    }
    const draft = await this.prisma.siteContentDraft.upsert({
      where: { pageKey: body.pageKey },
      create: {
        pageKey: body.pageKey,
        contentJson: body.contentJson,
        updatedById: req.adminUser.id,
      },
      update: {
        contentJson: body.contentJson,
        updatedById: req.adminUser.id,
      },
    });
    await this.audit(req, "EDITOR_DRAFT_SAVED", "SiteContentDraft", draft.id, {
      pageKey: body.pageKey,
    });
    return { draft };
  }

  @Post("editor/publish")
  @RequirePermissions("CONTENT_PUBLISH")
  async publishEditor(
    @Body() body: { pageKey?: string; key?: string; section?: string; content?: any; summary?: string },
    @Req() req: AuthedRequest,
  ) {
    if (body.key && body.content !== undefined) {
      await this.prisma.siteContent.upsert({
        where: { key: body.key },
        create: {
          key: body.key,
          section: body.section || body.pageKey || "global",
          content: body.content,
        },
        update: {
          content: body.content,
        },
      });
    } else if (body.pageKey) {
      const draft = await this.prisma.siteContentDraft.findUnique({
        where: { pageKey: body.pageKey },
      });
      if (draft) {
        await this.prisma.siteContent.upsert({
          where: { key: draft.pageKey },
          create: {
            key: draft.pageKey,
            section: draft.pageKey,
            content: draft.contentJson as any,
          },
          update: {
            content: draft.contentJson as any,
          },
        });
      }
    }

    const allPublished = await this.prisma.siteContent.findMany();
    const versionCode = `V-${Date.now().toString().slice(-6)}`;

    const version = await this.prisma.siteContentVersion.create({
      data: {
        versionCode,
        pageKey: body.pageKey || "site",
        contentJson: allPublished as any,
        publishedById: req.adminUser.id,
        publishedByName: req.adminUser.name,
        summary: body.summary || `Published update ${versionCode}`,
      },
    });

    await this.audit(req, "EDITOR_PUBLISHED", "SiteContentVersion", version.id, {
      versionCode,
    });
    return { version };
  }

  @Post("editor/restore/:versionId")
  @RequirePermissions("CONTENT_PUBLISH")
  async restoreEditorVersion(
    @Param("versionId") versionId: string,
    @Req() req: AuthedRequest,
  ) {
    const version = await this.prisma.siteContentVersion.findUnique({
      where: { id: versionId },
    });
    if (!version) throw new NotFoundException("Version not found");

    const items = Array.isArray(version.contentJson)
      ? (version.contentJson as Array<{ key: string; section: string; content: any }>)
      : [];

    for (const item of items) {
      if (item.key && item.content) {
        await this.prisma.siteContent.upsert({
          where: { key: item.key },
          create: {
            key: item.key,
            section: item.section || "global",
            content: item.content,
          },
          update: {
            content: item.content,
          },
        });
      }
    }

    await this.audit(req, "EDITOR_VERSION_RESTORED", "SiteContentVersion", versionId);
    return { ok: true, restoredCount: items.length };
  }

  // ---- MEDIA LIBRARY ----
  @Get("media")
  @RequirePermissions("CONTENT_READ")
  async listMedia() {
    const media = await this.prisma.mediaAsset.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return { media };
  }

  @Post("media")
  @RequirePermissions("CONTENT_WRITE")
  async createMedia(
    @Body()
    body: {
      fileName: string;
      publicUrl: string;
      mimeType?: string;
      sizeBytes?: number;
      altText?: string;
      category?: string;
    },
    @Req() req: AuthedRequest,
  ) {
    if (!body.fileName || !body.publicUrl) {
      throw new BadRequestException("fileName and publicUrl are required");
    }
    const asset = await this.prisma.mediaAsset.create({
      data: {
        fileName: body.fileName.trim(),
        originalName: body.fileName.trim(),
        mimeType: body.mimeType || "image/jpeg",
        sizeBytes: body.sizeBytes || 1024,
        storageKey: `media-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        publicUrl: body.publicUrl.trim(),
        altText: body.altText || body.fileName.trim(),
        category: body.category || "image",
        uploadedByName: req.adminUser.name,
      },
    });
    await this.audit(req, "MEDIA_CREATED", "MediaAsset", asset.id);
    return { asset };
  }

  @Delete("media/:id")
  @RequirePermissions("CONTENT_WRITE")
  async deleteMedia(@Param("id") id: string, @Req() req: AuthedRequest) {
    await this.prisma.mediaAsset.delete({ where: { id } });
    await this.audit(req, "MEDIA_DELETED", "MediaAsset", id);
    return { ok: true };
  }

  // ---- CERTIFICATE TEMPLATES & FULL ISSUANCE ----
  @Get("certificate-templates")
  @RequirePermissions("CERTIFICATES_READ")
  async listCertTemplates() {
    return this.certService.listTemplates();
  }

  @Post("certificate-templates")
  @RequirePermissions("CERTIFICATES_ISSUE")
  async createCertTemplate(@Body() body: any, @Req() req: AuthedRequest) {
    const res = await this.certService.createTemplate(body);
    await this.audit(req, "CERTIFICATE_TEMPLATE_CREATED", "CertificateTemplate", res.template.id);
    return res;
  }

  @Patch("certificate-templates/:id")
  @RequirePermissions("CERTIFICATES_ISSUE")
  async updateCertTemplate(
    @Param("id") id: string,
    @Body() body: any,
    @Req() req: AuthedRequest,
  ) {
    const res = await this.certService.updateTemplate(id, body);
    await this.audit(req, "CERTIFICATE_TEMPLATE_UPDATED", "CertificateTemplate", id);
    return res;
  }

  @Delete("certificate-templates/:id")
  @RequirePermissions("CERTIFICATES_ISSUE")
  async deleteCertTemplate(@Param("id") id: string, @Req() req: AuthedRequest) {
    await this.certService.deleteTemplate(id);
    await this.audit(req, "CERTIFICATE_TEMPLATE_DELETED", "CertificateTemplate", id);
    return { ok: true };
  }

  @Get("certificates-full")
  @RequirePermissions("CERTIFICATES_READ")
  async listCertificatesFull(@Query("q") q?: string, @Query("status") status?: string) {
    return this.certService.listCertificates(q, status);
  }

  @Post("certificates-full/issue")
  @RequirePermissions("CERTIFICATES_ISSUE")
  async issueSingleCertificate(@Body() body: any, @Req() req: AuthedRequest) {
    return this.certService.issueSingle(body, req.adminUser.id, req.adminUser.email);
  }

  @Post("certificates-full/bulk-zip")
  @RequirePermissions("CERTIFICATES_ISSUE")
  async issueBulkZip(
    @Body() body: { items: any[]; templateId?: string },
    @Req() req: AuthedRequest,
    @Res() res: Response,
  ) {
    const { zipBuffer } = await this.certService.issueBulkZip(
      body.items,
      body.templateId,
      req.adminUser.id,
      req.adminUser.email,
    );
    res.setHeader("Content-Type", "application/zip");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="VLearnin-Bulk-Certificates-${new Date().toISOString().slice(0, 10)}.zip"`,
    );
    res.send(zipBuffer);
  }

  @Post("certificates-full/:id/revoke")
  @HttpCode(HttpStatus.OK)
  @RequirePermissions("CERTIFICATES_REVOKE")
  async revokeCert(
    @Param("id") id: string,
    @Body() body: { reason?: string },
    @Req() req: AuthedRequest,
  ) {
    return this.certService.revoke(
      id,
      body.reason || "Revoked by administrator",
      req.adminUser.id,
      req.adminUser.email,
    );
  }

  @Post("certificates-full/:id/reissue")
  @HttpCode(HttpStatus.OK)
  @RequirePermissions("CERTIFICATES_ISSUE")
  async reissueCert(@Param("id") id: string, @Req() req: AuthedRequest) {
    return this.certService.reissue(id, req.adminUser.id, req.adminUser.email);
  }

  @Get("certificates-full/:id/pdf")
  @RequirePermissions("CERTIFICATES_READ")
  async downloadCertPdf(@Param("id") id: string, @Res() res: Response) {
    const cert = await this.prisma.certificate.findUnique({
      where: { id },
      include: { student: true, course: true },
    });
    if (!cert) throw new NotFoundException("Certificate not found");

    const buffer = await this.pdfService.generateCertificatePdf({
      certificateId: cert.certificateId,
      recipientName: cert.recipientName,
      programmeTitle: cert.programmeTitle,
      programmeDuration: cert.programmeDuration,
      capstoneStatus: cert.capstoneStatus,
      grade: cert.grade,
      issueDate: cert.issueDate,
      verificationUrl: `https://vlearnin.web.app/verify-certificate/${cert.certificateId}`,
    });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="VLearnin-Certificate-${cert.certificateId}.pdf"`,
    );
    res.send(buffer);
  }

  // ---- BACKUP, EXCEL EXPORT/IMPORT & RESTORE ----
  @Get("backup/history")
  @RequirePermissions("BACKUP_EXPORT")
  async backupHistory() {
    return this.backupService.listHistory();
  }

  @Post("backup/export-xlsx")
  @RequirePermissions("BACKUP_EXPORT")
  async exportXlsx(
    @Body() body: { tables?: string[] },
    @Req() req: AuthedRequest,
    @Res() res: Response,
  ) {
    const { buffer, fileName } = await this.backupService.exportXlsx(
      body?.tables || [],
      req.adminUser.email,
      req.adminUser.id,
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.send(buffer);
  }

  @Post("backup/import-xlsx/preview")
  @HttpCode(HttpStatus.OK)
  @RequirePermissions("BACKUP_IMPORT")
  async previewXlsx(@Body() body: { base64: string }) {
    if (!body?.base64) throw new BadRequestException("Base64 workbook payload is required");
    const buffer = Buffer.from(body.base64, "base64");
    return this.backupService.previewXlsx(buffer);
  }

  @Post("backup/import-xlsx/apply")
  @HttpCode(HttpStatus.OK)
  @RequirePermissions("BACKUP_IMPORT")
  async applyXlsx(
    @Body()
    body: {
      base64: string;
      fileName?: string;
      strategy?: "SKIP_DUPLICATES" | "UPDATE_EXISTING";
    },
    @Req() req: AuthedRequest,
  ) {
    if (!body?.base64) throw new BadRequestException("Base64 workbook payload is required");
    const buffer = Buffer.from(body.base64, "base64");
    return this.backupService.applyXlsx(
      buffer,
      body.fileName || "import.xlsx",
      body.strategy || "SKIP_DUPLICATES",
      req.adminUser.id,
      req.adminUser.email,
    );
  }

  @Post("backup/export-json")
  @RequirePermissions("BACKUP_EXPORT")
  async exportJson(@Req() req: AuthedRequest, @Res() res: Response) {
    const { fileName, payload } = await this.backupService.exportJsonBackup(
      req.adminUser.id,
      req.adminUser.email,
    );
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.send(JSON.stringify(payload, null, 2));
  }

  @Post("backup/restore-json/preview")
  @HttpCode(HttpStatus.OK)
  @RequirePermissions("BACKUP_RESTORE")
  async previewRestore(@Body() body: { payload: any }) {
    return this.backupService.previewJsonRestore(body.payload);
  }

  @Post("backup/restore-json/apply")
  @HttpCode(HttpStatus.OK)
  @RequirePermissions("BACKUP_RESTORE")
  async applyRestore(@Body() body: { payload: any }, @Req() req: AuthedRequest) {
    return this.backupService.applyJsonRestore(
      body.payload,
      req.adminUser.id,
      req.adminUser.email,
    );
  }

  // ---- PROFILE, ACCESS MANAGEMENT, NOTIFICATIONS & AUDIT ----
  @Get("profile")
  async getProfile(@Req() req: AuthedRequest) {
    const admin = await this.prisma.adminUser.findUnique({
      where: { id: req.adminUser.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        permissions: true,
        phone: true,
        avatarUrl: true,
        accountStatus: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });
    return {
      profile: admin
        ? {
            ...admin,
            effectivePermissions: getEffectivePermissions(admin.role, admin.permissions),
          }
        : null,
    };
  }

  @Patch("profile")
  async updateProfile(
    @Body() body: { name?: string; phone?: string; avatarUrl?: string },
    @Req() req: AuthedRequest,
  ) {
    const updated = await this.prisma.adminUser.update({
      where: { id: req.adminUser.id },
      data: {
        ...(body.name !== undefined ? { name: body.name.trim() } : {}),
        ...(body.phone !== undefined ? { phone: body.phone?.trim() || null } : {}),
        ...(body.avatarUrl !== undefined ? { avatarUrl: body.avatarUrl?.trim() || null } : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        avatarUrl: true,
      },
    });
    await this.audit(req, "ADMIN_PROFILE_UPDATED", "AdminUser", req.adminUser.id);
    return { profile: updated };
  }

  @Get("access/users")
  @RequirePermissions("ACCESS_MANAGE")
  async listAdminUsers() {
    const users = await this.prisma.adminUser.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        permissions: true,
        accountStatus: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return { users };
  }

  @Post("access/users")
  @RequirePermissions("ACCESS_MANAGE")
  async createAdminUser(
    @Body() body: { email: string; name: string; role: string; permissions?: string[] },
    @Req() req: AuthedRequest,
  ) {
    const email = body.email.trim().toLowerCase();
    const exists = await this.prisma.adminUser.findUnique({ where: { email } });
    if (exists) throw new ConflictException("Administrator email already exists");

    const user = await this.prisma.adminUser.create({
      data: {
        email,
        name: body.name.trim(),
        role: (body.role as any) || "ADMIN",
        permissions: body.permissions || [],
        accountStatus: "ACTIVE",
        isActive: true,
        invitedById: req.adminUser.id,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        permissions: true,
        accountStatus: true,
        isActive: true,
      },
    });
    await this.audit(req, "ADMIN_USER_INVITED", "AdminUser", user.id, { email, role: user.role });
    return { user };
  }

  @Patch("access/users/:id")
  @RequirePermissions("ACCESS_MANAGE")
  async updateAdminUser(
    @Param("id") id: string,
    @Body()
    body: {
      role?: string;
      permissions?: string[];
      accountStatus?: string;
      isActive?: boolean;
      name?: string;
    },
    @Req() req: AuthedRequest,
  ) {
    const user = await this.prisma.adminUser.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: body.name.trim() } : {}),
        ...(body.role !== undefined ? { role: body.role as any } : {}),
        ...(body.permissions !== undefined ? { permissions: body.permissions } : {}),
        ...(body.accountStatus !== undefined ? { accountStatus: body.accountStatus as any } : {}),
        ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        permissions: true,
        accountStatus: true,
        isActive: true,
      },
    });
    await this.audit(req, "ADMIN_USER_UPDATED", "AdminUser", id, body);
    return { user };
  }

  @Get("notifications")
  @RequirePermissions("DASHBOARD_VIEW")
  async listNotifications() {
    const notifications = await this.prisma.notification.findMany({
      where: { recipientType: "ADMIN" },
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    return { notifications };
  }

  @Patch("notifications/:id/read")
  @RequirePermissions("DASHBOARD_VIEW")
  async markNotificationRead(@Param("id") id: string) {
    await this.prisma.notification.updateMany({
      where: { id, recipientType: "ADMIN" },
      data: { isRead: true },
    });
    return { ok: true };
  }

  @Post("notifications/read-all")
  @HttpCode(HttpStatus.OK)
  @RequirePermissions("DASHBOARD_VIEW")
  async markAllNotificationsRead() {
    await this.prisma.notification.updateMany({
      where: { recipientType: "ADMIN", isRead: false },
      data: { isRead: true },
    });
    return { ok: true };
  }

  @Get("audit-logs")
  @RequirePermissions("AUDIT_VIEW")
  async listAuditLogs(@Query("action") action?: string) {
    const logs = await this.prisma.auditLog.findMany({
      where: action ? { action: { contains: action } } : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return { logs };
  }
}
