import { Module } from "@nestjs/common";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";
import { PrismaModule } from "./prisma/prisma.module";
import { EmailService } from "./common/email.service";
import { PdfService } from "./common/pdf.service";
import { MediaUploadController } from "./common/media-upload.controller";
import { AuthService } from "./auth/auth.service";
import { AuthController } from "./auth/auth.controller";
import { PublicController } from "./public/public.controller";
import { AdminController } from "./admin/admin.controller";
import { AdminPlatformController } from "./admin/admin-platform.controller";
import { AdminV3Controller } from "./admin/admin-v3.controller";
import { AdminBackupService } from "./admin/admin-backup.service";
import { AdminCertificatesService } from "./admin/admin-certificates.service";
import { StudentService } from "./student/student.service";
import { StudentController } from "./student/student.controller";
import { StudentLearningController } from "./student/student-learning.controller";
import { StudentAuthGuard } from "./student/student.guard";

@Module({
  imports: [
    PrismaModule,
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 120,
      },
    ]),
  ],
  controllers: [
    AuthController,
    PublicController,
    AdminController,
    AdminPlatformController,
    AdminV3Controller,
    StudentController,
    StudentLearningController,
    MediaUploadController,
  ],
  providers: [
    EmailService,
    PdfService,
    AuthService,
    AdminBackupService,
    AdminCertificatesService,
    StudentService,
    StudentAuthGuard,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
