"use client";

import { getApiUrl } from "./api";
import { handleDemoStudentRequest } from "./demo-router";
import {
  demoStudentLogin,
  demoStudentLogout,
  demoStudentRegister,
  shouldUseDemoMode,
} from "./demo-store";

export interface StudentProfile {
  id: string;
  studentCode: string;
  fullName: string;
  displayName?: string | null;
  email: string | null;
  phone?: string | null;
  city?: string | null;
  qualification?: string | null;
  collegeName?: string | null;
  interestedProgramme?: string | null;
  preferredMode: string;
  avatarUrl?: string | null;
  accountStatus: string;
  emailVerified: boolean;
  createdAt: string;
  role: "STUDENT";
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=")[1]) : null;
}

export async function studentFetch<T = any>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  if (shouldUseDemoMode()) {
    return handleDemoStudentRequest<T>(path, init);
  }

  const method = (init.method || "GET").toUpperCase();
  const headers: Record<string, string> = {
    ...(init.body && !(init.body instanceof FormData)
      ? { "Content-Type": "application/json" }
      : {}),
    ...(init.headers as Record<string, string>),
  };

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = readCookie("vlearnin_student_csrf");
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
    return handleDemoStudentRequest<T>(path, init);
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

export async function getStudentMe(): Promise<{
  student: StudentProfile;
  unreadNotifications: number;
} | null> {
  try {
    return await studentFetch("/student/me");
  } catch {
    return null;
  }
}

export async function loginStudent(email: string, password: string) {
  if (shouldUseDemoMode()) {
    return demoStudentLogin(email, password);
  }
  return studentFetch<{ student: StudentProfile; csrfToken: string }>(
    "/student/auth/login",
    {
      method: "POST",
      body: JSON.stringify({ email, password }),
    },
  );
}

export async function registerStudent(input: {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  college?: string;
  degree?: string;
  city?: string;
  referralCode?: string;
}) {
  if (shouldUseDemoMode()) {
    return demoStudentRegister(input);
  }
  return studentFetch<{ student: StudentProfile; csrfToken: string }>(
    "/student/auth/register",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

export async function loginStudentGoogle(idToken: string) {
  return studentFetch<{ student: StudentProfile; csrfToken: string }>(
    "/student/auth/google",
    {
      method: "POST",
      body: JSON.stringify({ idToken }),
    },
  );
}

export async function logoutStudent() {
  demoStudentLogout();
  if (!shouldUseDemoMode()) {
    try {
      await studentFetch("/student/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
  }
}

export async function enrollInCourse(input: {
  courseId?: string;
  courseSlug?: string;
  batchId?: string;
  notes?: string;
  discountCode?: string;
  paymentVerified?: boolean;
}) {
  return studentFetch("/student/enroll", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
