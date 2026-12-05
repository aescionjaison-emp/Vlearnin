import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Request } from "express";
import { AuthService, CSRF_COOKIE_NAME, SESSION_COOKIE_NAME } from "./auth.service";
import { getEffectivePermissions, Permission, PERMISSIONS_KEY } from "./rbac";

export const ROLES_KEY = "roles";
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<
      Request & {
        adminUser?: {
          id: string;
          email: string;
          name: string;
          role: string;
          permissions: Permission[];
        };
      }
    >();

    const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
    if (!rawToken) {
      throw new UnauthorizedException("Authentication required");
    }

    const session = await this.authService.validateSession(rawToken);
    if (!session || !session.adminUser) {
      throw new UnauthorizedException("Invalid or expired session");
    }

    if (
      !session.adminUser.isActive ||
      session.adminUser.accountStatus === "SUSPENDED" ||
      session.adminUser.accountStatus === "ARCHIVED"
    ) {
      throw new ForbiddenException("Administrator account is inactive");
    }

    const method = req.method.toUpperCase();
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      const csrfCookie = req.cookies?.[CSRF_COOKIE_NAME];
      const csrfHeader = req.headers["x-csrf-token"];
      if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
        throw new ForbiddenException("Invalid CSRF token");
      }
    }

    const permissions = getEffectivePermissions(
      session.adminUser.role,
      session.adminUser.permissions,
    );

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (requiredRoles && requiredRoles.length > 0) {
      if (!requiredRoles.includes(session.adminUser.role)) {
        throw new ForbiddenException("Insufficient permissions for this role");
      }
    }

    const requiredPerms = this.reflector.getAllAndOverride<Permission[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (requiredPerms && requiredPerms.length > 0) {
      const hasAll = requiredPerms.every((perm) => permissions.includes(perm));
      if (!hasAll) {
        throw new ForbiddenException("Insufficient permissions for this action");
      }
    }

    req.adminUser = {
      id: session.adminUser.id,
      email: session.adminUser.email,
      name: session.adminUser.name,
      role: session.adminUser.role,
      permissions,
    };

    return true;
  }
}
