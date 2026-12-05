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
  SUPER_ADMIN: [...ALL_PERMISSIONS],
  ADMIN: [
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
    "AUDIT_VIEW",
    "SETTINGS_MANAGE",
  ],
  COURSE_MANAGER: [
    "DASHBOARD_VIEW",
    "COURSES_READ",
    "COURSES_WRITE",
    "MENTORS_READ",
    "MENTORS_WRITE",
    "STUDENTS_READ",
  ],
  STUDENT_MANAGER: [
    "DASHBOARD_VIEW",
    "STUDENTS_READ",
    "STUDENTS_WRITE",
    "COURSES_READ",
    "CERTIFICATES_READ",
  ],
  CONTENT_EDITOR: [
    "DASHBOARD_VIEW",
    "CONTENT_READ",
    "CONTENT_WRITE",
    "CONTENT_PUBLISH",
    "COURSES_READ",
  ],
  CERTIFICATE_MANAGER: [
    "DASHBOARD_VIEW",
    "STUDENTS_READ",
    "COURSES_READ",
    "CERTIFICATES_READ",
    "CERTIFICATES_ISSUE",
    "CERTIFICATES_REVOKE",
  ],
  BACKUP_MANAGER: [
    "DASHBOARD_VIEW",
    "BACKUP_EXPORT",
    "BACKUP_IMPORT",
    "BACKUP_RESTORE",
    "AUDIT_VIEW",
  ],
  EDITOR: [
    "DASHBOARD_VIEW",
    "CONTENT_READ",
    "CONTENT_WRITE",
    "COURSES_READ",
    "STUDENTS_READ",
  ],
  VIEWER: [
    "DASHBOARD_VIEW",
    "STUDENTS_READ",
    "COURSES_READ",
    "MENTORS_READ",
    "CONTENT_READ",
    "CERTIFICATES_READ",
  ],
};

export function getEffectivePermissions(
  role: string,
  customPermissions?: unknown,
): Permission[] {
  if (role === "SUPER_ADMIN") {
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
