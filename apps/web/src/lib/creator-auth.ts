"use client";

import { getApiUrl } from "./api";
import { getDemoState, saveDemoState, shouldUseDemoMode } from "./demo-store";

export interface CreatorProfile {
  id: string;
  creatorCode: string;
  fullName: string;
  email: string;
  designation: string;
  expertise: string;
  photoUrl?: string | null;
  accountStatus: string;
  approvalStatus: string;
  role: "CREATOR";
}

const CREATOR_DEMO_KEY = "vlearnin_demo_creator_session";

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=")[1]) : null;
}

function handleDemoCreatorRequest<T = any>(path: string, init: RequestInit = {}): T {
  const method = (init.method || "GET").toUpperCase();
  const body =
    typeof init.body === "string" && init.body ? JSON.parse(init.body) : {};
  const state = getDemoState();
  const rawSess =
    typeof window !== "undefined" ? window.localStorage.getItem(CREATOR_DEMO_KEY) : null;
  const session = rawSess ? JSON.parse(rawSess) : null;

  if (path === "/creator/auth/login" && method === "POST") {
    const email = String(body.email || "").trim().toLowerCase();
    const validDemo =
      (email === "creator@vlearnin.com" && body.password === "Creator@2026") ||
      (email === "creator.demo@vlearnin.example" &&
        body.password === "VLearnin-Creator!2026");
    if (!validDemo) throw new Error("Invalid creator email or password.");
    const profile: CreatorProfile = {
      id: "crt-demo-1",
      creatorCode: "VLN-CRT-1001",
      fullName:
        email === "creator.demo@vlearnin.example"
          ? "Ananya Rao"
          : "VLearnin Content Creator",
      email,
      designation: "Lead AI & Analytics Instructor",
      expertise: "Generative AI, Power BI & Business Analytics",
      photoUrl: "/images/domain-analytics.jpg",
      accountStatus: "ACTIVE",
      approvalStatus: "ACTIVE",
      role: "CREATOR",
    };
    window.localStorage.setItem(CREATOR_DEMO_KEY, JSON.stringify(profile));
    return { creator: profile, csrfToken: "demo-creator-csrf" } as T;
  }

  if (path === "/creator/auth/apply" && method === "POST") {
    return {
      ok: true,
      message:
        "Application submitted! An administrator will review and approve your Creator account.",
    } as T;
  }

  if (path === "/creator/me" || path === "/creator/dashboard") {
    if (!session) throw new Error("Creator authentication required");
    const courses = state.courses;
    return {
      creator: session,
      stats: {
        myCourses: courses.length,
        draftCourses: courses.filter((c) => c.status === "DRAFT").length,
        pendingApproval: 0,
        approvedCourses: courses.length,
        publishedCourses: courses.filter((c) => c.status === "PUBLISHED").length,
        changesRequested: 0,
        totalLessons: courses.reduce(
          (s, c) => s + (c.modules?.length || 0) * 2,
          0,
        ),
        enrolledStudents: state.enrollments.length,
      },
      drafts: courses.filter((c) =>
        ["DRAFT", "CHANGES_REQUESTED"].includes(c.approvalStatus || c.status),
      ),
      courses,
      submissions: (state.submissions || []).map((sub: any) => ({
        ...sub,
        course: courses.find((c) => c.id === sub.courseId) || sub.course,
      })),
      notifications: (state.notifications || []).filter(
        (n) => n.recipientType === "CREATOR",
      ),
    } as T;
  }

  if (path === "/creator/categories") {
    return {
      categories: [
        { id: "ai-business-intelligence", name: "AI & Business Intelligence" },
        { id: "corporate-finance-capital-markets", name: "Corporate Finance & Capital Markets" },
        { id: "digital-marketing-creative-media", name: "Digital Marketing & Creative Media" },
      ],
    } as T;
  }

  if (path === "/creator/courses" && method === "POST") {
    const created = {
      id: `course-${Date.now()}`,
      slug: `${String(body.title || "course").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-4)}`,
      title: body.title,
      summary: body.summary || "",
      overview: body.overview || "",
      idealFor: body.idealFor || "",
      durationHours: Number(body.durationHours || 30),
      imageUrl: body.imageUrl || "/images/course-ai-commerce.jpg",
      status: "DRAFT",
      approvalStatus: "DRAFT",
      modules: [],
    };
    state.courses.unshift(created);
    saveDemoState(state);
    return { course: created } as T;
  }

  if (path.startsWith("/creator/courses/") && path.endsWith("/modules") && method === "POST") {
    const courseId = path.split("/")[3];
    const course = state.courses.find((c) => c.id === courseId);
    if (course) {
      course.modules = course.modules || [];
      const mod = {
        id: `mod-${Date.now()}`,
        moduleNumber: course.modules.length + 1,
        title: body.title,
        durationHours: Number(body.durationHours || 6),
        lessons: [],
      };
      course.modules.push(mod);
      saveDemoState(state);
      return { module: mod } as T;
    }
  }

  if (path.startsWith("/creator/courses/") && path.endsWith("/submit") && method === "POST") {
    const courseId = path.split("/")[3];
    const course = state.courses.find((c) => c.id === courseId);
    if (course) {
      course.approvalStatus = "SUBMITTED_FOR_REVIEW";
      state.submissions = state.submissions || [];
      const versionNumber =
        state.submissions.filter((s: any) => s.courseId === courseId).length + 1;
      const sub = {
        id: `sub-${Date.now()}`,
        courseId,
        creatorId: session?.id || "crt-demo-1",
        creator: session || {
          id: "crt-demo-1",
          fullName: "VLearnin Content Creator",
          email: "creator@vlearnin.com",
        },
        versionNumber,
        status: "SUBMITTED_FOR_REVIEW",
        submittedAt: new Date().toISOString(),
        adminSummary: null,
        feedbackItems: [],
      };
      state.submissions.unshift(sub);
      state.notifications.unshift({
        id: `notif-${Date.now()}`,
        recipientType: "ADMIN",
        title: `Course Submitted for Approval: ${course.title}`,
        message: `Version v${versionNumber} submitted for review.`,
        category: "INFO",
        isRead: false,
        createdAt: new Date().toISOString(),
      });
      saveDemoState(state);
      return { submission: sub } as T;
    }
  }

  if (path.startsWith("/creator/feedback/") && path.endsWith("/reply") && method === "POST") {
    const fbId = path.split("/")[3];
    for (const sub of state.submissions || []) {
      const fb = (sub.feedbackItems || []).find((f: any) => f.id === fbId);
      if (fb) {
        fb.creatorReply = body.reply;
        fb.isResolved = true;
      }
    }
    saveDemoState(state);
    return { ok: true } as T;
  }

  if (path.startsWith("/creator/courses/") && method === "PATCH") {
    const courseId = path.split("/")[3];
    const course = state.courses.find((c) => c.id === courseId);
    if (course) {
      Object.assign(course, body);
      saveDemoState(state);
      return { course } as T;
    }
  }

  if (path.startsWith("/creator/modules/") && path.endsWith("/lessons") && method === "POST") {
    const moduleId = path.split("/")[3];
    for (const c of state.courses) {
      const mod = (c.modules || []).find((m: any) => m.id === moduleId);
      if (mod) {
        mod.lessons = mod.lessons || [];
        const lesson = { id: `les-${Date.now()}`, lessonNumber: mod.lessons.length + 1, ...body };
        mod.lessons.push(lesson);
        saveDemoState(state);
        return { lesson } as T;
      }
    }
  }

  if (path.startsWith("/creator/lessons/") && method === "DELETE") {
    const lessonId = path.split("/")[3];
    for (const c of state.courses) {
      for (const m of c.modules || []) {
        m.lessons = (m.lessons || []).filter((l: any) => l.id !== lessonId);
      }
    }
    saveDemoState(state);
    return { ok: true } as T;
  }

  if (path === "/media/creator/upload" && method === "POST") {
    const url =
      body.idbUrl ||
      body.dataUrl ||
      (body.category === "video"
        ? "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
        : "/images/course-ai-commerce.jpg");
    return { asset: { publicUrl: url } } as T;
  }

  return {} as T;
}

export async function creatorFetch<T = any>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  if (shouldUseDemoMode()) {
    return handleDemoCreatorRequest<T>(path, init);
  }

  const method = (init.method || "GET").toUpperCase();
  const headers: Record<string, string> = {
    ...(init.body && !(init.body instanceof FormData)
      ? { "Content-Type": "application/json" }
      : {}),
    ...(init.headers as Record<string, string>),
  };

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = readCookie("vlearnin_creator_csrf");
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
    return handleDemoCreatorRequest<T>(path, init);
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

  return res.json();
}

export async function loginCreator(email: string, password: string) {
  return creatorFetch<{ creator: CreatorProfile; csrfToken: string }>(
    "/creator/auth/login",
    {
      method: "POST",
      body: JSON.stringify({ email, password }),
    },
  );
}

export async function applyCreator(input: any) {
  return creatorFetch<{ ok: boolean; message: string }>("/creator/auth/apply", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function logoutCreator() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(CREATOR_DEMO_KEY);
  }
  if (!shouldUseDemoMode()) {
    try {
      await creatorFetch("/creator/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
  }
}
