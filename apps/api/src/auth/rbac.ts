import { SetMetadata } from "@nestjs/common";

export const PERMISSIONS_KEY = "permissions";
export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export const ALL_PERMISSIONS = [
  "DASHBOARD_VIEW",
  "STUDENTS_READ",
  "STUDENTS_WRITE",
  "COURSES_READ",
  "COURSES_WRITE",
  "MENTORS_READ",
  "MENTORS_WRITE",
  "CONTENT_READ",
  "CONTENT_WRITE",
  "CONTENT_PUBLISH",
  "CERTIFICATES_READ",
  "CERTIFICATES_ISSUE",
  "CERTIFICATES_REVOKE",
  "BACKUP_EXPORT",
  "BACKUP_IMPORT",
  "BACKUP_RESTORE",
  "ACCESS_MANAGE",
  "AUDIT_VIEW",
  "SETTINGS_MANAGE",
] as const;

export type Permission = (typeof ALL_PERMISSIONS)[number];

export const ROLE_PERMISSION_MAP: Record<string, Permission[]> = {
  ADMIN: [...ALL_PERMISSIONS],
  STUDENT: [],
};

export function getEffectivePermissions(
  role: string,
  customPermissions?: unknown,
): Permission[] {
  if (role === "ADMIN" || role === "SUPER_ADMIN") {
    return [...ALL_PERMISSIONS];
  }
  const base = ROLE_PERMISSION_MAP[role] || [];
  if (Array.isArray(customPermissions) && customPermissions.length > 0) {
    const valid = customPermissions.filter(
      (p): p is Permission =>
        typeof p === "string" && (ALL_PERMISSIONS as readonly string[]).includes(p),
    );
    return Array.from(new Set([...base, ...valid]));
  }
  return base;
}
