import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { AdminAuthGuard } from "../auth/auth.guard";
import { PrismaService } from "../prisma/prisma.service";

@Controller()
export class AdminV3Controller {
  constructor(private readonly prisma: PrismaService) {}

  // ==========================================
  // PUBLIC SITE DOCUMENT & DISCOUNT VALIDATION
  // ==========================================
  @Get("public/site-document")
  async getPublicSiteDocument() {
    const doc = await this.prisma.siteDocument.findUnique({ where: { id: "main" } });
    return { published: doc?.publishedJson || null, updatedAt: doc?.updatedAt || null };
  }

  @Post("public/discounts/validate")
  async validateDiscount(@Body() body: { code?: string; courseId?: string; feeAmount?: number }) {
    const code = String(body.code || "").trim().toUpperCase();
    if (!code) throw new BadRequestException("Discount or referral code is required.");
    const baseFee = Number(body.feeAmount || 0);

    const discount = await this.prisma.discount.findUnique({ where: { code } });
    if (discount) {
      if (!discount.isActive) throw new BadRequestException("This discount offer is inactive.");
      const now = new Date();
      if (discount.startDate && discount.startDate > now) {
        throw new BadRequestException("This offer has not started yet.");
      }
      if (discount.expiryDate && discount.expiryDate < now) {
        throw new BadRequestException("This coupon code has expired.");
      }
      if (discount.usedCount >= discount.maxUses) {
        throw new BadRequestException("This coupon has reached its maximum usage limit.");
      }
      const allowedCourses = Array.isArray(discount.courseIds) ? (discount.courseIds as string[]) : [];
      if (allowedCourses.length > 0 && body.courseId && !allowedCourses.includes(body.courseId)) {
        throw new BadRequestException("This coupon is not valid for the selected course.");
      }
      const discountAmount =
        discount.type === "FIXED"
          ? Math.min(baseFee, discount.value)
          : Math.round((baseFee * discount.value) / 100);
      return {
        valid: true,
        source: "DISCOUNT",
        code: discount.code,
        title: discount.title,
        discountAmount,
        finalFee: Math.max(0, baseFee - discountAmount),
      };
    }

    const vendor = await this.prisma.vendor.findUnique({ where: { referralCode: code } });
    if (vendor && vendor.status === "ACTIVE") {
      const discountAmount = Math.round((baseFee * vendor.discountPercent) / 100);
      return {
        valid: true,
        source: "VENDOR_REFERRAL",
        code: vendor.referralCode,
        title: `${vendor.name} Referral (${vendor.discountPercent}% Off)`,
        vendorId: vendor.id,
        discountAmount,
        finalFee: Math.max(0, baseFee - discountAmount),
      };
    }

    throw new BadRequestException("Invalid or expired discount / referral code.");
  }

  // ==========================================
  // ADMIN SITE DOCUMENT (VISUAL + MANUAL SYNC)
  // ==========================================
  @UseGuards(AdminAuthGuard)
  @Get("admin/v3/site-document")
  async getAdminSiteDocument() {
    const doc = await this.prisma.siteDocument.findUnique({ where: { id: "main" } });
    return { document: doc };
  }

  @UseGuards(AdminAuthGuard)
  @Put("admin/v3/site-document/draft")
  async saveSiteDraft(@Body() body: { draftJson: any }) {
    const existing = await this.prisma.siteDocument.findUnique({ where: { id: "main" } });
    const doc = await this.prisma.siteDocument.upsert({
      where: { id: "main" },
      update: { draftJson: body.draftJson },
      create: {
        id: "main",
        draftJson: body.draftJson,
        publishedJson: existing?.publishedJson || body.draftJson,
        versionsJson: [],
      },
    });
    return { document: doc };
  }

  @UseGuards(AdminAuthGuard)
  @Post("admin/v3/site-document/publish")
  async publishSiteDocument(@Body() body: { contentJson?: any; label?: string }) {
    const existing = await this.prisma.siteDocument.findUnique({ where: { id: "main" } });
    const nextContent = body.contentJson || existing?.draftJson;
    if (!nextContent) throw new BadRequestException("No website content to publish.");
    const prevVersions = Array.isArray(existing?.versionsJson) ? (existing!.versionsJson as any[]) : [];
    const versions = [
      {
        id: `ver-${Date.now()}`,
        label: body.label || `Published ${new Date().toLocaleString()}`,
        createdAt: new Date().toISOString(),
        content: nextContent,
      },
      ...prevVersions,
    ].slice(0, 20);
    const doc = await this.prisma.siteDocument.upsert({
      where: { id: "main" },
      update: {
        draftJson: nextContent,
        publishedJson: nextContent,
        versionsJson: versions,
      },
      create: {
        id: "main",
        draftJson: nextContent,
        publishedJson: nextContent,
        versionsJson: versions,
      },
    });
    return { document: doc };
  }

  // ==========================================
  // ADMIN 6-STEP COURSE BUILDER (DIRECT PUBLISH)
  // ==========================================
  @UseGuards(AdminAuthGuard)
  @Post("admin/v3/courses/:id/modules")
  async addModule(@Param("id") courseId: string, @Body() body: any) {
    const count = await this.prisma.courseModule.count({ where: { courseId } });
    const mod = await this.prisma.courseModule.create({
      data: {
        courseId,
        moduleNumber: Number(body.moduleNumber || count + 1),
        title: String(body.title || `Module ${count + 1}`),
        durationHours: Number(body.durationHours || 6),
        summary: String(body.summary || "Practical module sessions and exercises."),
        topics: body.topics || [],
      },
      include: { lessons: true },
    });
    return { module: mod };
  }

  @UseGuards(AdminAuthGuard)
  @Patch("admin/v3/modules/:id")
  async updateModule(@Param("id") id: string, @Body() body: any) {
    const mod = await this.prisma.courseModule.update({
      where: { id },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.durationHours !== undefined ? { durationHours: Number(body.durationHours) } : {}),
        ...(body.summary !== undefined ? { summary: body.summary } : {}),
        ...(body.moduleNumber !== undefined ? { moduleNumber: Number(body.moduleNumber) } : {}),
      },
    });
    return { module: mod };
  }

  @UseGuards(AdminAuthGuard)
  @Delete("admin/v3/modules/:id")
  async deleteModule(@Param("id") id: string) {
    await this.prisma.courseModule.delete({ where: { id } });
    return { ok: true };
  }

  @UseGuards(AdminAuthGuard)
  @Post("admin/v3/modules/:id/lessons")
  async addLesson(@Param("id") moduleId: string, @Body() body: any) {
    const mod = await this.prisma.courseModule.findUnique({ where: { id: moduleId } });
    if (!mod) throw new NotFoundException("Module not found.");
    const count = await this.prisma.courseLesson.count({ where: { moduleId } });
    const lesson = await this.prisma.courseLesson.create({
      data: {
        moduleId,
        lessonNumber: Number(body.lessonNumber || count + 1),
        title: String(body.title || `Lesson ${count + 1}`),
        lessonType: String(body.lessonType || "VIDEO"),
        description: body.description || null,
        videoUrl: body.videoUrl || null,
        resourceUrl: body.resourceUrl || null,
        contentBody: body.contentBody || null,
        durationSeconds: Number(body.durationSeconds || 600),
      },
    });
    return { lesson };
  }

  @UseGuards(AdminAuthGuard)
  @Patch("admin/v3/lessons/:id")
  async updateLesson(@Param("id") id: string, @Body() body: any) {
    const lesson = await this.prisma.courseLesson.update({
      where: { id },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.lessonType !== undefined ? { lessonType: body.lessonType } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.videoUrl !== undefined ? { videoUrl: body.videoUrl } : {}),
        ...(body.resourceUrl !== undefined ? { resourceUrl: body.resourceUrl } : {}),
        ...(body.contentBody !== undefined ? { contentBody: body.contentBody } : {}),
        ...(body.durationSeconds !== undefined ? { durationSeconds: Number(body.durationSeconds) } : {}),
      },
    });
    return { lesson };
  }

  @UseGuards(AdminAuthGuard)
  @Delete("admin/v3/lessons/:id")
  async deleteLesson(@Param("id") id: string) {
    await this.prisma.courseLesson.delete({ where: { id } });
    return { ok: true };
  }

  @UseGuards(AdminAuthGuard)
  @Post("admin/v3/courses/:id/status")
  async setCoursePublishStatus(
    @Param("id") id: string,
    @Body() body: { status: "DRAFT" | "PUBLISHED" | "ARCHIVED" },
  ) {
    const status = body.status || "PUBLISHED";
    const course = await this.prisma.course.update({
      where: { id },
      data: {
        status,
        approvalStatus: status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
      },
    });
    return { course };
  }

  // ==========================================
  // DISCOUNTS & OFFERS
  // ==========================================
  @UseGuards(AdminAuthGuard)
  @Get("admin/v3/discounts")
  async listDiscounts() {
    const discounts = await this.prisma.discount.findMany({ orderBy: { createdAt: "desc" } });
    return { discounts };
  }

  @UseGuards(AdminAuthGuard)
  @Post("admin/v3/discounts")
  async createDiscount(@Body() body: any) {
    const code = String(body.code || `VL-${Date.now().toString().slice(-4)}`).trim().toUpperCase();
    const discount = await this.prisma.discount.create({
      data: {
        code,
        title: String(body.title || code),
        type: String(body.type || "PERCENTAGE"),
        value: Number(body.value || 10),
        courseIds: body.courseIds || [],
        studentId: body.studentId || null,
        startDate: body.startDate ? new Date(body.startDate) : null,
        expiryDate: body.expiryDate ? new Date(body.expiryDate) : null,
        maxUses: Number(body.maxUses || 100),
        isActive: body.isActive !== false,
        showBanner: Boolean(body.showBanner),
        bannerText: body.bannerText || null,
      },
    });
    return { discount };
  }

  @UseGuards(AdminAuthGuard)
  @Patch("admin/v3/discounts/:id")
  async updateDiscount(@Param("id") id: string, @Body() body: any) {
    const discount = await this.prisma.discount.update({
      where: { id },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.type !== undefined ? { type: body.type } : {}),
        ...(body.value !== undefined ? { value: Number(body.value) } : {}),
        ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
        ...(body.showBanner !== undefined ? { showBanner: Boolean(body.showBanner) } : {}),
        ...(body.bannerText !== undefined ? { bannerText: body.bannerText } : {}),
        ...(body.maxUses !== undefined ? { maxUses: Number(body.maxUses) } : {}),
      },
    });
    return { discount };
  }

  @UseGuards(AdminAuthGuard)
  @Delete("admin/v3/discounts/:id")
  async deleteDiscount(@Param("id") id: string) {
    await this.prisma.discount.delete({ where: { id } });
    return { ok: true };
  }

  // ==========================================
  // VENDORS & STUDENT REFERRALS
  // ==========================================
  @UseGuards(AdminAuthGuard)
  @Get("admin/v3/vendors")
  async listVendors() {
    const vendors = await this.prisma.vendor.findMany({
      include: { referrals: true },
      orderBy: { createdAt: "desc" },
    });
    return { vendors };
  }

  @UseGuards(AdminAuthGuard)
  @Post("admin/v3/vendors")
  async createVendor(@Body() body: any) {
    const count = await this.prisma.vendor.count();
    const vendorCode = `VL-VEN-${String(count + 1).padStart(4, "0")}`;
    const referralCode = String(
      body.referralCode || `VL-VENDOR${String(count + 1).padStart(2, "0")}`,
    )
      .trim()
      .toUpperCase();
    const vendor = await this.prisma.vendor.create({
      data: {
        vendorCode,
        name: String(body.name || "Partner Vendor"),
        email: body.email || null,
        phone: body.phone || null,
        referralCode,
        discountPercent: Number(body.discountPercent ?? 10),
        commissionPercent: Number(body.commissionPercent ?? 10),
        status: "ACTIVE",
      },
    });
    return { vendor };
  }

  @UseGuards(AdminAuthGuard)
  @Patch("admin/v3/vendors/:id")
  async updateVendor(@Param("id") id: string, @Body() body: any) {
    const vendor = await this.prisma.vendor.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.email !== undefined ? { email: body.email } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.discountPercent !== undefined ? { discountPercent: Number(body.discountPercent) } : {}),
        ...(body.commissionPercent !== undefined ? { commissionPercent: Number(body.commissionPercent) } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
      },
    });
    return { vendor };
  }

  @UseGuards(AdminAuthGuard)
  @Delete("admin/v3/vendors/:id")
  async deleteVendor(@Param("id") id: string) {
    await this.prisma.vendor.delete({ where: { id } });
    return { ok: true };
  }

  @UseGuards(AdminAuthGuard)
  @Post("admin/v3/vendors/:id/assign-student")
  async assignStudentToVendor(
    @Param("id") vendorId: string,
    @Body() body: { studentId: string; courseId?: string },
  ) {
    const student = await this.prisma.student.findUnique({ where: { id: body.studentId } });
    if (!student) throw new NotFoundException("Student not found.");
    const refId = student.referenceId || `VL-REF-${student.studentCode.slice(-4)}`;
    const existing = await this.prisma.vendorReferral.findFirst({
      where: { studentId: student.id, vendorId },
    });
    if (existing) throw new BadRequestException("Student is already assigned to this vendor.");
    const referral = await this.prisma.vendorReferral.create({
      data: {
        vendorId,
        studentId: student.id,
        studentReferenceId: refId,
        courseId: body.courseId || null,
        status: "PENDING",
      },
    });
    await this.prisma.student.update({
      where: { id: student.id },
      data: { vendorId, referenceId: refId },
    });
    return { referral };
  }

  // ==========================================
  // TRAINEE MANAGEMENT
  // ==========================================
  @UseGuards(AdminAuthGuard)
  @Get("admin/v3/trainees")
  async listTrainees() {
    const trainees = await this.prisma.traineeRecord.findMany({
      orderBy: { updatedAt: "desc" },
    });
    return { trainees };
  }

  @UseGuards(AdminAuthGuard)
  @Post("admin/v3/trainees")
  async upsertTrainee(@Body() body: any) {
    const trainee = await this.prisma.traineeRecord.upsert({
      where: {
        studentId_courseId: {
          studentId: String(body.studentId),
          courseId: String(body.courseId),
        },
      },
      update: {
        batchId: body.batchId || null,
        attendancePercent: Number(body.attendancePercent ?? 100),
        completionStatus: String(body.completionStatus || "IN_PROGRESS"),
        notes: body.notes || null,
      },
      create: {
        studentId: String(body.studentId),
        courseId: String(body.courseId),
        batchId: body.batchId || null,
        attendancePercent: Number(body.attendancePercent ?? 100),
        completionStatus: String(body.completionStatus || "IN_PROGRESS"),
        notes: body.notes || null,
      },
    });
    return { trainee };
  }
}
