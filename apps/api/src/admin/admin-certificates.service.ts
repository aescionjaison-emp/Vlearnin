import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomBytes } from "crypto";
import JSZip from "jszip";
import { PrismaService } from "../prisma/prisma.service";
import { PdfService } from "../common/pdf.service";
import { EmailService } from "../common/email.service";

@Injectable()
export class AdminCertificatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pdfService: PdfService,
    private readonly emailService: EmailService,
  ) {}

  async listTemplates() {
    const templates = await this.prisma.certificateTemplate.findMany({
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    });
    return { templates };
  }

  async createTemplate(input: {
    name: string;
    description?: string;
    layoutJson: any;
    isDefault?: boolean;
  }) {
    if (input.isDefault) {
      await this.prisma.certificateTemplate.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      });
    }
    const template = await this.prisma.certificateTemplate.create({
      data: {
        name: input.name,
        description: input.description || null,
        layoutJson: input.layoutJson || {},
        isDefault: Boolean(input.isDefault),
      },
    });
    return { template };
  }

  async updateTemplate(
    id: string,
    input: { name?: string; description?: string; layoutJson?: any; isDefault?: boolean },
  ) {
    if (input.isDefault) {
      await this.prisma.certificateTemplate.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      });
    }
    const template = await this.prisma.certificateTemplate.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.layoutJson !== undefined ? { layoutJson: input.layoutJson } : {}),
        ...(input.isDefault !== undefined ? { isDefault: input.isDefault } : {}),
      },
    });
    return { template };
  }

  async deleteTemplate(id: string) {
    await this.prisma.certificateTemplate.delete({ where: { id } });
    return { ok: true };
  }

  async listCertificates(q?: string, status?: string) {
    const certificates = await this.prisma.certificate.findMany({
      where: {
        ...(status ? { status: status as any } : {}),
        ...(q
          ? {
              OR: [
                { certificateId: { contains: q } },
                { recipientName: { contains: q } },
                { student: { fullName: { contains: q } } },
                { student: { email: { contains: q } } },
              ],
            }
          : {}),
      },
      include: {
        student: { select: { id: true, fullName: true, email: true, studentCode: true } },
        course: { select: { id: true, title: true, slug: true, durationHours: true } },
        template: { select: { id: true, name: true } },
      },
      orderBy: { issueDate: "desc" },
      take: 200,
    });
    return { certificates };
  }

  private async generateCertificateCode(): Promise<string> {
    const year = new Date().getFullYear();
    for (let i = 0; i < 6; i++) {
      const rand = Math.floor(100000 + Math.random() * 900000);
      const code = `VLN-${year}-${rand}`;
      const exists = await this.prisma.certificate.findUnique({
        where: { certificateId: code },
      });
      if (!exists) return code;
    }
    return `VLN-${year}-${Date.now().toString().slice(-6)}`;
  }

  async issueSingle(
    input: {
      studentId: string;
      courseId: string;
      templateId?: string;
      completionDate?: string;
      instructorName?: string;
      grade?: string;
    },
    adminId: string,
    adminEmail: string,
  ) {
    const [student, course] = await Promise.all([
      this.prisma.student.findUnique({ where: { id: input.studentId } }),
      this.prisma.course.findUnique({ where: { id: input.courseId } }),
    ]);
    if (!student || !course) {
      throw new NotFoundException("Student or course not found");
    }

    const certificateId = await this.generateCertificateCode();
    const verificationToken = randomBytes(16).toString("hex");
    const completionDate = input.completionDate
      ? new Date(input.completionDate)
      : new Date();
    const issueDate = new Date();
    const verifyUrl = `${process.env.PUBLIC_WEB_URL || "https://vlearnin.web.app"}/verify-certificate/${certificateId}`;

    const cert = await this.prisma.certificate.create({
      data: {
        certificateId,
        verificationToken,
        studentId: student.id,
        courseId: course.id,
        templateId: input.templateId || null,
        recipientName: student.fullName,
        programmeTitle: course.title,
        programmeDuration: course.durationLabel || `${course.durationHours} Hours`,
        grade: input.grade || "Merit",
        completionDate,
        issueDate,
        issuingAuthority: input.instructorName || "VLearnin Academy, Bengaluru",
        issuedById: adminId,
        status: "ACTIVE",
      },
      include: { student: true, course: true },
    });

    await this.prisma.enrollment.updateMany({
      where: { studentId: student.id, courseId: course.id },
      data: { status: "COMPLETED", completedAt: completionDate },
    });

    await this.prisma.notification.create({
      data: {
        recipientType: "STUDENT",
        recipientId: student.id,
        title: `Certificate Issued: ${course.title}`,
        message: `Your certificate (${certificateId}) for ${course.title} is now ready to download and verify.`,
        category: "SUCCESS",
        link: "/student/certificates",
      },
    });

    if (student.email) {
      await this.emailService.sendMail({
        to: student.email,
        subject: `VLearnin Certificate Issued — ${course.title} (${certificateId})`,
        html: `<p>Congratulations ${student.fullName}!</p><p>Your VLearnin certificate <strong>${certificateId}</strong> for <strong>${course.title}</strong> has been issued. Verify it anytime at <a href="${verifyUrl}">${verifyUrl}</a>.</p>`,
      });
    }

    await this.prisma.certificateAuditLog.create({
      data: {
        certificateId: cert.id,
        action: "ISSUED",
        actorId: adminId,
        details: `Issued to ${student.fullName} for ${course.title}`,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: adminId,
        actorEmail: adminEmail,
        action: "CERTIFICATE_ISSUED",
        entityType: "Certificate",
        entityId: cert.id,
        metadata: { certificateId, studentId: student.id, courseId: course.id },
      },
    });

    return { certificate: cert };
  }

  async issueBulkZip(
    items: Array<{
      studentId: string;
      courseId: string;
      completionDate?: string;
      instructorName?: string;
      grade?: string;
    }>,
    templateId: string | undefined,
    adminId: string,
    adminEmail: string,
  ) {
    if (!items || items.length === 0) {
      throw new BadRequestException("At least one certificate entry is required");
    }

    const zip = new JSZip();
    const issued: Array<{ certificateId: string; studentName: string; courseTitle: string }> = [];

    for (const item of items) {
      const { certificate } = await this.issueSingle(
        { ...item, templateId },
        adminId,
        adminEmail,
      );
      const pdfBuffer = await this.pdfService.generateCertificatePdf({
        certificateId: certificate.certificateId,
        recipientName: certificate.recipientName,
        programmeTitle: certificate.programmeTitle,
        programmeDuration: certificate.programmeDuration,
        capstoneStatus: certificate.capstoneStatus,
        grade: certificate.grade,
        issueDate: certificate.issueDate,
        verificationUrl: `${process.env.PUBLIC_WEB_URL || "https://vlearnin.web.app"}/verify-certificate/${certificate.certificateId}`,
      });

      const safeName = certificate.recipientName.replace(/[^a-zA-Z0-9_-]/g, "_");
      zip.file(`${certificate.certificateId}-${safeName}.pdf`, pdfBuffer);
      issued.push({
        certificateId: certificate.certificateId,
        studentName: certificate.recipientName,
        courseTitle: certificate.programmeTitle,
      });
    }

    const zipBuffer = await zip.generateAsync({ type: "nodebuffer" });
    return { zipBuffer, issued };
  }

  async revoke(id: string, reason: string, adminId: string, adminEmail: string) {
    const cert = await this.prisma.certificate.update({
      where: { id },
      data: {
        status: "REVOKED",
        revokedAt: new Date(),
        revocationReason: reason || "Revoked by administrator",
        revokedById: adminId,
      },
      include: { student: true, course: true },
    });

    await this.prisma.certificateAuditLog.create({
      data: {
        certificateId: cert.id,
        action: "REVOKED",
        actorId: adminId,
        details: reason || "Revoked by administrator",
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: adminId,
        actorEmail: adminEmail,
        action: "CERTIFICATE_REVOKED",
        entityType: "Certificate",
        entityId: cert.id,
        metadata: { certificateId: cert.certificateId, reason },
      },
    });

    return { certificate: cert };
  }

  async reissue(id: string, adminId: string, adminEmail: string) {
    const cert = await this.prisma.certificate.update({
      where: { id },
      data: {
        status: "ACTIVE",
        revokedAt: null,
        revocationReason: null,
        issueDate: new Date(),
        reissueCount: { increment: 1 },
      },
      include: { student: true, course: true },
    });

    await this.prisma.certificateAuditLog.create({
      data: {
        certificateId: cert.id,
        action: "REISSUED",
        actorId: adminId,
        details: `Reissued (count: ${cert.reissueCount})`,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: adminId,
        actorEmail: adminEmail,
        action: "CERTIFICATE_REISSUED",
        entityType: "Certificate",
        entityId: cert.id,
        metadata: { certificateId: cert.certificateId },
      },
    });

    return { certificate: cert };
  }
}
