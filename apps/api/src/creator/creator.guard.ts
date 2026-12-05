import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Request } from "express";
import {
  CREATOR_CSRF_COOKIE_NAME,
  CREATOR_SESSION_COOKIE_NAME,
  CreatorService,
} from "./creator.service";

@Injectable()
export class CreatorAuthGuard implements CanActivate {
  constructor(private readonly creatorService: CreatorService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<
      Request & {
        creatorUser?: { id: string; email: string; fullName: string };
      }
    >();

    const rawToken = req.cookies?.[CREATOR_SESSION_COOKIE_NAME];
    if (!rawToken) throw new UnauthorizedException("Creator authentication required");

    const session = await this.creatorService.validateSession(rawToken);
    if (!session || !session.creator) {
      throw new UnauthorizedException("Invalid or expired creator session");
    }

    if (
      session.creator.accountStatus !== "ACTIVE" &&
      session.creator.approvalStatus !== "APPROVED" &&
      session.creator.approvalStatus !== "ACTIVE"
    ) {
      throw new ForbiddenException("Creator account is not active");
    }

    const method = req.method.toUpperCase();
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      const csrfCookie = req.cookies?.[CREATOR_CSRF_COOKIE_NAME];
      const csrfHeader = req.headers["x-csrf-token"];
      if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
        throw new ForbiddenException("Invalid CSRF token");
      }
    }

    req.creatorUser = {
      id: session.creator.id,
      email: session.creator.email,
      fullName: session.creator.fullName,
    };
    return true;
  }
}
