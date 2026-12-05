import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Request } from "express";
import {
  STUDENT_CSRF_COOKIE_NAME,
  STUDENT_SESSION_COOKIE_NAME,
  StudentService,
} from "./student.service";

@Injectable()
export class StudentAuthGuard implements CanActivate {
  constructor(private readonly studentService: StudentService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<
      Request & {
        studentUser?: {
          id: string;
          email: string;
          fullName: string;
          accountStatus: string;
        };
      }
    >();

    const rawToken = req.cookies?.[STUDENT_SESSION_COOKIE_NAME];
    if (!rawToken) {
      throw new UnauthorizedException("Student authentication required");
    }

    const session = await this.studentService.validateSession(rawToken);
    if (!session || !session.student) {
      throw new UnauthorizedException("Invalid or expired student session");
    }

    if (session.student.accountStatus !== "ACTIVE") {
      throw new ForbiddenException("Student account is suspended or archived");
    }

    const method = req.method.toUpperCase();
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      const csrfCookie = req.cookies?.[STUDENT_CSRF_COOKIE_NAME];
      const csrfHeader = req.headers["x-csrf-token"];
      if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
        throw new ForbiddenException("Invalid CSRF token");
      }
    }

    req.studentUser = {
      id: session.student.id,
      email: session.student.email || "",
      fullName: session.student.fullName,
      accountStatus: session.student.accountStatus,
    };

    return true;
  }
}
