"use client";

import { getApiUrl } from "./api";
import { handleDemoAdminRequest } from "./demo-router";
import {
  demoAdminLogin,
  demoAdminLogout,
  shouldUseDemoMode,
} from "./demo-store";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  permissions: string[];
  avatarUrl?: string | null;
  phone?: string | null;
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=")[1]) : null;
}

export async function adminFetch<T = any>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  if (shouldUseDemoMode()) {
    return handleDemoAdminRequest<T>(path, init);
  }

  const method = (init.method || "GET").toUpperCase();
  const headers: Record<string, string> = {
    ...(init.body && !(init.body instanceof FormData)
      ? { "Content-Type": "application/json" }
      : {}),
    ...(init.headers as Record<string, string>),
  };

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = readCookie("vlearnin_csrf_token");
    if (csrf) headers["x-csrf-token"] = csrf;
  }

  let res: Response;
  try {
    res = await fetch(getApiUrl(path), {
      ...init,
      headers,
      credentials: "include",
    });
  } catch {
    return handleDemoAdminRequest<T>(path, init);
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      message = err.message || err.error || message;
    } catch {
      // ignore
    }
    throw new Error(Array.isArray(message) ? message.join(", ") : message);
  }

  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    return res.json();
  }
  return res as unknown as T;
}

export async function loginAdminPassword(email: string, password: string) {
  if (shouldUseDemoMode()) {
    return demoAdminLogin(email, password);
  }
  try {
    return await adminFetch<{ user: AdminUser; csrfToken: string }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
    );
  } catch (err) {
    if (err instanceof Error && err.message.includes("Unable to connect")) {
      return demoAdminLogin(email, password);
    }
    throw err;
  }
}

export async function requestAdminOtp(email: string) {
  return adminFetch<{
    ok: boolean;
    message: string;
    expiresInSeconds: number;
    cooldownSeconds: number;
  }>("/auth/admin/otp/request", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function verifyAdminOtp(email: string, otp: string) {
  return adminFetch<{ user: AdminUser; csrfToken: string }>(
    "/auth/admin/otp/verify",
    {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    },
  );
}

export async function getAdminSession(): Promise<AdminUser | null> {
  try {
    const data = await adminFetch<{ user: AdminUser }>("/auth/admin/me");
    return data.user;
  } catch {
    return null;
  }
}

export async function logoutAdmin() {
  demoAdminLogout();
  if (!shouldUseDemoMode()) {
    try {
      await adminFetch("/auth/admin/logout", { method: "POST" });
    } catch {
      // ignore
    }
  }
}

export function hasAdminPermission(
  user: AdminUser | null | undefined,
  permission: string,
): boolean {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN") return true;
  return Array.isArray(user.permissions) && user.permissions.includes(permission);
}
