import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { Request, Response } from "express";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { PrismaService } from "../prisma/prisma.service";
import { AdminAuthGuard } from "../auth/auth.guard";
import { CreatorAuthGuard } from "../creator/creator.guard";

const UPLOAD_DIR = join(process.cwd(), "uploads");
const ALLOWED_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/webm",
  "application/pdf",
  "font/woff2",
  "text/vtt",
]);

@Controller("media")
export class MediaUploadController {
  constructor(private readonly prisma: PrismaService) {
    if (!existsSync(UPLOAD_DIR)) {
      mkdirSync(UPLOAD_DIR, { recursive: true });
    }
  }

  private saveFile(body: {
    fileName: string;
    mimeType: string;
    base64: string;
    category?: string;
    altText?: string;
    uploaderName: string;
  }) {
    if (!body.fileName || !body.base64 || !body.mimeType) {
      throw new BadRequestException("fileName, mimeType, and base64 are required");
    }
    if (!ALLOWED_MIMES.has(body.mimeType)) {
      throw new BadRequestException(`Unsupported media type: ${body.mimeType}`);
    }

    const cleanBase64 = body.base64.includes(",")
      ? body.base64.split(",")[1]
      : body.base64;
    const buffer = Buffer.from(cleanBase64, "base64");
    if (buffer.byteLength > 50 * 1024 * 1024) {
      throw new BadRequestException("File exceeds 50 MB upload limit");
    }

    const safeExt = body.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storageKey = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeExt}`;
    writeFileSync(join(UPLOAD_DIR, storageKey), buffer);

    const publicUrl = `/api/media/files/${storageKey}`;
    return this.prisma.mediaAsset.create({
      data: {
        fileName: body.fileName,
        originalName: body.fileName,
        mimeType: body.mimeType,
        sizeBytes: buffer.byteLength,
        storageKey,
        publicUrl,
        category: body.category || (body.mimeType.startsWith("video/") ? "video" : "image"),
        altText: body.altText || body.fileName,
        uploadedByName: body.uploaderName,
      },
    });
  }

  @Post("admin/upload")
  @UseGuards(AdminAuthGuard)
  async adminUpload(
    @Body()
    body: {
      fileName: string;
      mimeType: string;
      base64: string;
      category?: string;
      altText?: string;
    },
    @Req() req: Request & { adminUser: { name: string } },
  ) {
    const asset = await this.saveFile({
      ...body,
      uploaderName: req.adminUser.name,
    });
    return { asset };
  }

  @Post("creator/upload")
  @UseGuards(CreatorAuthGuard)
  async creatorUpload(
    @Body()
    body: {
      fileName: string;
      mimeType: string;
      base64: string;
      category?: string;
      altText?: string;
    },
    @Req() req: Request & { creatorUser: { fullName: string } },
  ) {
    const asset = await this.saveFile({
      ...body,
      uploaderName: req.creatorUser.fullName,
    });
    return { asset };
  }

  @Get("files/:storageKey")
  async serveFile(@Param("storageKey") storageKey: string, @Res() res: Response) {
    const safeKey = storageKey.replace(/[^a-zA-Z0-9._-]/g, "");
    const filePath = join(UPLOAD_DIR, safeKey);
    if (!existsSync(filePath)) {
      throw new NotFoundException("Media file not found");
    }
    const asset = await this.prisma.mediaAsset.findUnique({
      where: { storageKey: safeKey },
    });
    if (asset?.mimeType) {
      res.setHeader("Content-Type", asset.mimeType);
    }
    res.send(readFileSync(filePath));
  }
}
