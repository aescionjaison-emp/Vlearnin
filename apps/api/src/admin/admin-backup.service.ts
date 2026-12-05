import { BadRequestException, Injectable } from "@nestjs/common";
import { createHash } from "crypto";
import * as ExcelJS from "exceljs";
import { PrismaService } from "../prisma/prisma.service";

const FORMULA_PREFIXES = ["=", "+", "-", "@", "\t", "\r"];

export function sanitizeExcelCell(val: unknown): string | number | boolean {
  if (val === null || val === undefined) return "";
  if (typeof val === "number" || typeof val === "boolean") return val;
  if (val instanceof Date) return val.toISOString();
  const str = String(val);
  if (str.length > 0 && FORMULA_PREFIXES.includes(str[0])) {
    return `'${str}`;
  }
  return str;
}

export function unsanitizeExcelCell(val: unknown): string {
  if (val === null || val === undefined) return "";
  const str = String(val).trim();
  if (str.startsWith("'") && str.length > 1 && FORMULA_PREFIXES.includes(str[1])) {
    return str.slice(1);
  }
  return str;
}

@Injectable()
export class AdminBackupService {
  constructor(private readonly prisma: PrismaService) {}

  async listHistory() {
    const [backups, imports] = await Promise.all([
      this.prisma.backupRecord.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      this.prisma.importJob.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
    ]);
    return { backups, imports };
  }

  async exportXlsx(tables: string[], adminEmail: string, adminId: string) {
    const selected =
      tables.length > 0
        ? tables
        : ["students", "courses", "batches", "enrollments", "mentors", "certificates"];

    const wb = new ExcelJS.Workbook();
    wb.creator = "VLearnin Admin Management System";
    wb.created = new Date();

    const recordCounts: Record<string, number> = {};

    if (selected.includes("students")) {
      const sheet = wb.addWorksheet("Students");
      sheet.columns = [
        { header: "StudentCode", key: "studentCode", width: 18 },
        { header: "FullName", key: "fullName", width: 26 },
        { header: "Email", key: "email", width: 30 },
        { header: "Phone", key: "phone", width: 18 },
        { header: "CollegeName", key: "collegeName", width: 28 },
        { header: "Qualification", key: "qualification", width: 18 },
        { header: "City", key: "city", width: 16 },
        { header: "AccountStatus", key: "accountStatus", width: 16 },
        { header: "EmailVerified", key: "emailVerified", width: 14 },
        { header: "CreatedAt", key: "createdAt", width: 24 },
      ];
      const rows = await this.prisma.student.findMany({ orderBy: { createdAt: "desc" } });
      recordCounts.students = rows.length;
      rows.forEach((r) =>
        sheet.addRow({
          studentCode: sanitizeExcelCell(r.studentCode),
          fullName: sanitizeExcelCell(r.fullName),
          email: sanitizeExcelCell(r.email),
          phone: sanitizeExcelCell(r.phone),
          collegeName: sanitizeExcelCell(r.collegeName),
          qualification: sanitizeExcelCell(r.qualification),
          city: sanitizeExcelCell(r.city),
          accountStatus: sanitizeExcelCell(r.accountStatus),
          emailVerified: r.emailVerified,
          createdAt: sanitizeExcelCell(r.createdAt),
        }),
      );
    }

    if (selected.includes("courses")) {
      const sheet = wb.addWorksheet("Courses");
      sheet.columns = [
        { header: "Slug", key: "slug", width: 28 },
        { header: "Title", key: "title", width: 34 },
        { header: "Category", key: "category", width: 22 },
        { header: "DurationHours", key: "durationHours", width: 16 },
        { header: "FeeDisplay", key: "feeDisplay", width: 18 },
        { header: "Status", key: "status", width: 14 },
      ];
      const rows = await this.prisma.course.findMany({
        include: { category: { select: { name: true } } },
        orderBy: { displayOrder: "asc" },
      });
      recordCounts.courses = rows.length;
      rows.forEach((r) =>
        sheet.addRow({
          slug: sanitizeExcelCell(r.slug),
          title: sanitizeExcelCell(r.title),
          category: sanitizeExcelCell(r.category?.name),
          durationHours: r.durationHours,
          feeDisplay: sanitizeExcelCell(r.feeDisplay),
          status: sanitizeExcelCell(r.status),
        }),
      );
    }

    if (selected.includes("batches")) {
      const sheet = wb.addWorksheet("Batches");
      sheet.columns = [
        { header: "BatchCode", key: "batchCode", width: 18 },
        { header: "Name", key: "name", width: 28 },
        { header: "CourseTitle", key: "courseTitle", width: 30 },
        { header: "LearningMode", key: "learningMode", width: 22 },
        { header: "Schedule", key: "schedule", width: 24 },
        { header: "Capacity", key: "capacity", width: 12 },
        { header: "Status", key: "status", width: 14 },
      ];
      const rows = await this.prisma.courseBatch.findMany({
        include: { course: { select: { title: true } } },
        orderBy: { createdAt: "desc" },
      });
      recordCounts.batches = rows.length;
      rows.forEach((r) =>
        sheet.addRow({
          batchCode: sanitizeExcelCell(r.batchCode),
          name: sanitizeExcelCell(r.name),
          courseTitle: sanitizeExcelCell(r.course.title),
          learningMode: sanitizeExcelCell(r.learningMode),
          schedule: sanitizeExcelCell(r.schedule),
          capacity: r.capacity,
          status: sanitizeExcelCell(r.status),
        }),
      );
    }

    if (selected.includes("enrollments")) {
      const sheet = wb.addWorksheet("Enrollments");
      sheet.columns = [
        { header: "StudentEmail", key: "studentEmail", width: 30 },
        { header: "StudentName", key: "studentName", width: 24 },
        { header: "CourseTitle", key: "courseTitle", width: 30 },
        { header: "Status", key: "status", width: 14 },
        { header: "BatchCode", key: "batchCode", width: 18 },
        { header: "EnrolledAt", key: "enrolledAt", width: 24 },
      ];
      const rows = await this.prisma.enrollment.findMany({
        include: {
          student: { select: { email: true, fullName: true } },
          course: { select: { title: true } },
        },
        orderBy: { enrolledAt: "desc" },
      });
      recordCounts.enrollments = rows.length;
      rows.forEach((r) =>
        sheet.addRow({
          studentEmail: sanitizeExcelCell(r.student.email),
          studentName: sanitizeExcelCell(r.student.fullName),
          courseTitle: sanitizeExcelCell(r.course.title),
          status: sanitizeExcelCell(r.status),
          batchCode: sanitizeExcelCell(r.batchCode),
          enrolledAt: sanitizeExcelCell(r.enrolledAt),
        }),
      );
    }

    if (selected.includes("mentors")) {
      const sheet = wb.addWorksheet("Mentors");
      sheet.columns = [
        { header: "MentorCode", key: "mentorCode", width: 18 },
        { header: "FullName", key: "fullName", width: 26 },
        { header: "Email", key: "email", width: 28 },
        { header: "Designation", key: "designation", width: 24 },
        { header: "Specialization", key: "specialization", width: 26 },
        { header: "Status", key: "status", width: 14 },
      ];
      const rows = await this.prisma.mentor.findMany({ orderBy: { createdAt: "desc" } });
      recordCounts.mentors = rows.length;
      rows.forEach((r) =>
        sheet.addRow({
          mentorCode: sanitizeExcelCell(r.mentorCode),
          fullName: sanitizeExcelCell(r.fullName),
          email: sanitizeExcelCell(r.email),
          designation: sanitizeExcelCell(r.designation),
          specialization: sanitizeExcelCell(r.specialization),
          status: sanitizeExcelCell(r.status),
        }),
      );
    }

    if (selected.includes("certificates")) {
      const sheet = wb.addWorksheet("Certificates");
      sheet.columns = [
        { header: "CertificateID", key: "certificateId", width: 22 },
        { header: "RecipientName", key: "recipientName", width: 26 },
        { header: "StudentEmail", key: "studentEmail", width: 28 },
        { header: "ProgrammeTitle", key: "programmeTitle", width: 30 },
        { header: "Status", key: "status", width: 14 },
        { header: "IssueDate", key: "issueDate", width: 22 },
      ];
      const rows = await this.prisma.certificate.findMany({
        include: {
          student: { select: { email: true } },
        },
        orderBy: { issueDate: "desc" },
      });
      recordCounts.certificates = rows.length;
      rows.forEach((r) =>
        sheet.addRow({
          certificateId: sanitizeExcelCell(r.certificateId),
          recipientName: sanitizeExcelCell(r.recipientName),
          studentEmail: sanitizeExcelCell(r.student.email),
          programmeTitle: sanitizeExcelCell(r.programmeTitle),
          status: sanitizeExcelCell(r.status),
          issueDate: sanitizeExcelCell(r.issueDate),
        }),
      );
    }

    const buffer = Buffer.from(await wb.xlsx.writeBuffer());
    const checksum = createHash("sha256").update(buffer).digest("hex");
    const fileName = `VLearnin-Export-${new Date().toISOString().slice(0, 10)}.xlsx`;

    await this.prisma.backupRecord.create({
      data: {
        backupType: "XLSX_EXPORT",
        fileName,
        checksum,
        recordCounts,
        createdById: adminId,
        createdByName: adminEmail,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: adminId,
        actorEmail: adminEmail,
        action: "BACKUP_EXCEL_EXPORT",
        entityType: "BackupRecord",
        metadata: { fileName, recordCounts },
      },
    });

    return { buffer, fileName };
  }

  async previewXlsx(buffer: Buffer) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);

    const summary: Record<string, { total: number; valid: number; invalid: number; errors: string[] }> = {};

    const studentsSheet = wb.getWorksheet("Students");
    if (studentsSheet) {
      const errors: string[] = [];
      let total = 0;
      let valid = 0;
      studentsSheet.eachRow((row, rowNum) => {
        if (rowNum === 1) return;
        total++;
        const fullName = unsanitizeExcelCell(row.getCell(2).value);
        const email = unsanitizeExcelCell(row.getCell(3).value).toLowerCase();
        if (!fullName || !email || !email.includes("@")) {
          errors.push(`Students row ${rowNum}: missing valid FullName or Email`);
        } else {
          valid++;
        }
      });
      summary.students = { total, valid, invalid: total - valid, errors: errors.slice(0, 20) };
    }

    const mentorsSheet = wb.getWorksheet("Mentors");
    if (mentorsSheet) {
      const errors: string[] = [];
      let total = 0;
      let valid = 0;
      mentorsSheet.eachRow((row, rowNum) => {
        if (rowNum === 1) return;
        total++;
        const fullName = unsanitizeExcelCell(row.getCell(2).value) || unsanitizeExcelCell(row.getCell(1).value);
        if (!fullName) {
          errors.push(`Mentors row ${rowNum}: missing FullName`);
        } else {
          valid++;
        }
      });
      summary.mentors = { total, valid, invalid: total - valid, errors: errors.slice(0, 20) };
    }

    if (Object.keys(summary).length === 0) {
      throw new BadRequestException(
        "No supported worksheets found. Expected 'Students' or 'Mentors' sheets.",
      );
    }

    return { summary };
  }

  async applyXlsx(
    buffer: Buffer,
    fileName: string,
    strategy: "SKIP_DUPLICATES" | "UPDATE_EXISTING",
    adminId: string,
    adminEmail: string,
  ) {
    await this.createSafetySnapshot("PRE_IMPORT_SAFETY", adminId, adminEmail);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);

    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const errors: string[] = [];

    const studentsSheet = wb.getWorksheet("Students");
    if (studentsSheet) {
      const rows: Array<{
        studentCode: string;
        fullName: string;
        email: string;
        phone: string;
        collegeName: string;
        qualification: string;
        city: string;
      }> = [];
      studentsSheet.eachRow((row, rowNum) => {
        if (rowNum === 1) return;
        rows.push({
          studentCode: unsanitizeExcelCell(row.getCell(1).value),
          fullName: unsanitizeExcelCell(row.getCell(2).value),
          email: unsanitizeExcelCell(row.getCell(3).value).toLowerCase(),
          phone: unsanitizeExcelCell(row.getCell(4).value),
          collegeName: unsanitizeExcelCell(row.getCell(5).value),
          qualification: unsanitizeExcelCell(row.getCell(6).value),
          city: unsanitizeExcelCell(row.getCell(7).value),
        });
      });

      for (const r of rows) {
        if (!r.fullName || !r.email || !r.email.includes("@")) {
          errors.push(`Skipped invalid student row (${r.email || "no email"})`);
          skipped++;
          continue;
        }
        const existing = await this.prisma.student.findUnique({ where: { email: r.email } });
        if (existing) {
          if (strategy === "UPDATE_EXISTING") {
            await this.prisma.student.update({
              where: { id: existing.id },
              data: {
                fullName: r.fullName,
                phone: r.phone || existing.phone,
                collegeName: r.collegeName || existing.collegeName,
                qualification: r.qualification || existing.qualification,
                city: r.city || existing.city,
              },
            });
            updated++;
          } else {
            skipped++;
          }
        } else {
          await this.prisma.student.create({
            data: {
              studentCode: r.studentCode || `VLN-STU-${Math.floor(100000 + Math.random() * 900000)}`,
              fullName: r.fullName,
              email: r.email,
              phone: r.phone || null,
              collegeName: r.collegeName || null,
              qualification: r.qualification || null,
              city: r.city || null,
              accountStatus: "ACTIVE",
            },
          });
          inserted++;
        }
      }
    }

    const job = await this.prisma.importJob.create({
      data: {
        format: "XLSX",
        dataset: fileName,
        strategy,
        status: "SUCCESS",
        totalRows: inserted + updated + skipped,
        insertedRows: inserted,
        updatedRows: updated,
        skippedRows: skipped,
        errorRows: errors.length,
        errorsJson: errors,
        createdById: adminId,
        createdByName: adminEmail,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: adminId,
        actorEmail: adminEmail,
        action: "IMPORT_EXCEL_APPLIED",
        entityType: "ImportJob",
        entityId: job.id,
        metadata: { inserted, updated, skipped, strategy },
      },
    });

    return { job };
  }

  async createSafetySnapshot(backupType: string, adminId: string, adminEmail: string) {
    const payload = await this.buildJsonSnapshot();
    const jsonString = JSON.stringify(payload);
    const checksum = createHash("sha256").update(jsonString).digest("hex");

    return this.prisma.backupRecord.create({
      data: {
        backupType,
        fileName: `VLearnin-${backupType}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
        checksum,
        recordCounts: payload.counts,
        payloadJson: payload as any,
        createdById: adminId,
        createdByName: adminEmail,
      },
    });
  }

  async buildJsonSnapshot() {
    const [
      students,
      courses,
      batches,
      enrollments,
      mentors,
      certificates,
      certificateTemplates,
      siteContent,
    ] = await Promise.all([
      this.prisma.student.findMany(),
      this.prisma.course.findMany({ include: { modules: true } }),
      this.prisma.courseBatch.findMany(),
      this.prisma.enrollment.findMany(),
      this.prisma.mentor.findMany(),
      this.prisma.certificate.findMany(),
      this.prisma.certificateTemplate.findMany(),
      this.prisma.siteContent.findMany(),
    ]);

    const safeStudents = students.map(
      ({ passwordHash, resetTokenHash, emailVerifyTokenHash, ...rest }) => rest,
    );

    return {
      schemaVersion: "2.0",
      platform: "VLearnin",
      exportedAt: new Date().toISOString(),
      counts: {
        students: safeStudents.length,
        courses: courses.length,
        batches: batches.length,
        enrollments: enrollments.length,
        mentors: mentors.length,
        certificates: certificates.length,
      },
      data: {
        students: safeStudents,
        courses,
        batches,
        enrollments,
        mentors,
        certificates,
        certificateTemplates,
        siteContent,
      },
    };
  }

  async exportJsonBackup(adminId: string, adminEmail: string) {
    const payload = await this.buildJsonSnapshot();
    const jsonString = JSON.stringify(payload, null, 2);
    const checksum = createHash("sha256").update(jsonString).digest("hex");
    const fileName = `VLearnin-Backup-${new Date().toISOString().slice(0, 10)}.json`;

    await this.prisma.backupRecord.create({
      data: {
        backupType: "JSON_FULL",
        fileName,
        checksum,
        recordCounts: payload.counts,
        createdById: adminId,
        createdByName: adminEmail,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: adminId,
        actorEmail: adminEmail,
        action: "BACKUP_JSON_EXPORT",
        entityType: "BackupRecord",
        metadata: { fileName, counts: payload.counts },
      },
    });

    return { fileName, payload, checksum };
  }

  previewJsonRestore(payload: any) {
    if (!payload || payload.schemaVersion !== "2.0" || !payload.data) {
      throw new BadRequestException("Invalid VLearnin v2.0 backup file");
    }
    return {
      valid: true,
      exportedAt: payload.exportedAt,
      counts: payload.counts || {},
    };
  }

  async applyJsonRestore(payload: any, adminId: string, adminEmail: string) {
    this.previewJsonRestore(payload);
    await this.createSafetySnapshot("PRE_RESTORE_SAFETY", adminId, adminEmail);

    const siteItems = Array.isArray(payload.data.siteContent)
      ? payload.data.siteContent
      : [];
    for (const item of siteItems) {
      if (item.key && item.content) {
        await this.prisma.siteContent.upsert({
          where: { key: item.key },
          create: {
            key: item.key,
            section: item.section || "global",
            title: item.title || null,
            content: item.content,
            isVisible: item.isVisible !== false,
          },
          update: {
            content: item.content,
            title: item.title || null,
            isVisible: item.isVisible !== false,
          },
        });
      }
    }

    await this.prisma.auditLog.create({
      data: {
        actorId: adminId,
        actorEmail: adminEmail,
        action: "BACKUP_JSON_RESTORED",
        entityType: "BackupRecord",
        metadata: { exportedAt: payload.exportedAt },
      },
    });

    return {
      ok: true,
      restoredSections: siteItems.length,
      message: "Safety snapshot created and backup restore completed.",
    };
  }
}
