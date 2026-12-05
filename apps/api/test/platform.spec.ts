import { describe, expect, it, vi } from "vitest";
import { createHash } from "crypto";
import {
  sanitizeExcelCell,
  unsanitizeExcelCell,
  AdminBackupService,
} from "../src/admin/admin-backup.service";
import { getEffectivePermissions } from "../src/auth/rbac";
import { AuthService } from "../src/auth/auth.service";

describe("VLearnin Platform Security, RBAC, OTP & Excel Sanitization", () => {
  it("escapes Excel formula injection prefixes and round-trips safely", () => {
    expect(sanitizeExcelCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeExcelCell("+1+1")).toBe("'+1+1");
    expect(sanitizeExcelCell("-2+3")).toBe("'-2+3");
    expect(sanitizeExcelCell("@SUM(1,2)")).toBe("'@SUM(1,2)");
    expect(sanitizeExcelCell("Aarav Sharma")).toBe("Aarav Sharma");
    expect(unsanitizeExcelCell("'=SUM(A1)")).toBe("=SUM(A1)");
  });

  it("enforces RBAC permission boundaries per role", () => {
    const superPerms = getEffectivePermissions("SUPER_ADMIN");
    expect(superPerms).toContain("ACCESS_MANAGE");
    expect(superPerms).toContain("BACKUP_RESTORE");

    const courseMgrPerms = getEffectivePermissions("COURSE_MANAGER");
    expect(courseMgrPerms).toContain("COURSES_WRITE");
    expect(courseMgrPerms).toContain("MENTORS_WRITE");
    expect(courseMgrPerms).not.toContain("ACCESS_MANAGE");
    expect(courseMgrPerms).not.toContain("BACKUP_RESTORE");

    const studentPerms = getEffectivePermissions("STUDENT");
    expect(studentPerms).toEqual([]);
  });

  it("validates JSON backup schema version during restore preview", () => {
    const backupService = new AdminBackupService({} as any);
    expect(() => backupService.previewJsonRestore({ schemaVersion: "1.0" })).toThrow();
    const valid = backupService.previewJsonRestore({
      schemaVersion: "2.0",
      exportedAt: "2026-06-01T00:00:00.000Z",
      counts: { students: 2 },
      data: { students: [] },
    });
    expect(valid.valid).toBe(true);
  });

  it("executes Admin OTP challenge lifecycle with SHA-256 hashing and single-use check", async () => {
    const prevDemo = process.env.DEMO_MODE;
    const prevEnv = process.env.NODE_ENV;
    process.env.DEMO_MODE = "true";
    process.env.NODE_ENV = "development";

    const challenges: any[] = [];
    const mockPrisma: any = {
      isConnected: true,
      adminUser: {
        findUnique: vi.fn().mockResolvedValue({
          id: "adm-1",
          email: "admin.demo@vlearnin.example",
          name: "Demo Admin",
          role: "SUPER_ADMIN",
          permissions: [],
          isActive: true,
          accountStatus: "ACTIVE",
        }),
        update: vi.fn().mockResolvedValue({}),
      },
      adminOtpChallenge: {
        findFirst: vi.fn().mockImplementation(async () => challenges[challenges.length - 1] || null),
        updateMany: vi.fn().mockResolvedValue({}),
        create: vi.fn().mockImplementation(async ({ data }: any) => {
          const rec = { id: "chl-1", attempts: 0, usedAt: null, createdAt: new Date(), ...data };
          challenges.push(rec);
          return rec;
        }),
        update: vi.fn().mockImplementation(async ({ data }: any) => {
          const latest = challenges[challenges.length - 1];
          if (data.usedAt) latest.usedAt = data.usedAt;
          if (data.attempts?.increment) latest.attempts += data.attempts.increment;
          return latest;
        }),
      },
      adminSession: {
        create: vi.fn().mockResolvedValue({}),
      },
      auditLog: {
        create: vi.fn().mockResolvedValue({}),
      },
    };
    const mockEmail: any = { sendMail: vi.fn().mockResolvedValue({ sent: true }) };
    const authService = new AuthService(mockPrisma, mockEmail);

    const reqRes = await authService.requestAdminOtp("admin.demo@vlearnin.example");
    expect(reqRes.ok).toBe(true);
    expect(challenges).toHaveLength(1);
    const expectedHash = createHash("sha256")
      .update("admin.demo@vlearnin.example:739241")
      .digest("hex");
    expect(challenges[0].otpHash).toBe(expectedHash);

    await expect(
      authService.verifyAdminOtp("admin.demo@vlearnin.example", "000000"),
    ).rejects.toThrow();
    expect(challenges[0].attempts).toBe(1);

    const verified = await authService.verifyAdminOtp("admin.demo@vlearnin.example", "739241");
    expect(verified.user.email).toBe("admin.demo@vlearnin.example");
    expect(challenges[0].usedAt).toBeInstanceOf(Date);

    process.env.DEMO_MODE = prevDemo;
    process.env.NODE_ENV = prevEnv;
  });
});
