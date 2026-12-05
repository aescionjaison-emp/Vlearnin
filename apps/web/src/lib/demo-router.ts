"use client";

import {
  demoAdminLogin,
  demoStudentLogin,
  demoStudentRegister,
  getDemoAdminSession,
  getDemoState,
  getDemoStudentSession,
  saveDemoState,
} from "./demo-store";

export function handleDemoAdminRequest<T = any>(
  path: string,
  init: RequestInit = {},
): T {
  const method = (init.method || "GET").toUpperCase();
  const body =
    typeof init.body === "string" && init.body ? JSON.parse(init.body) : {};
  const [cleanPath, queryStr] = path.split("?");
  const params = new URLSearchParams(queryStr || "");
  const state = getDemoState();
  const currentAdmin = getDemoAdminSession();

  if (cleanPath === "/auth/admin/me" || cleanPath === "/auth/me") {
    if (!currentAdmin) throw new Error("Authentication required");
    return { user: currentAdmin } as T;
  }

  if (cleanPath === "/auth/login") {
    return demoAdminLogin(body.email, body.password) as T;
  }

  if (cleanPath === "/admin/analytics") {
    return {
      metrics: {
        totalStudents: state.students.length,
        activeStudents: state.students.filter((s) => s.accountStatus === "ACTIVE").length,
        publishedCourses: state.courses.filter((c) => c.status === "PUBLISHED").length,
        totalCourses: state.courses.length,
        totalBatches: state.batches.length,
        activeEnrollments: state.enrollments.filter((e) =>
          ["ACTIVE", "REGISTERED", "UPCOMING"].includes(e.status),
        ).length,
        totalMentors: state.mentors.filter((m) => m.status === "ACTIVE").length,
        activeCertificates: state.certificates.filter((c) => c.status === "ACTIVE").length,
        revokedCertificates: state.certificates.filter((c) => c.status === "REVOKED").length,
        pendingEnquiries: 0,
        unreadNotifications: state.notifications.filter(
          (n) => n.recipientType === "ADMIN" && !n.isRead,
        ).length,
      },
      coursePopularity: state.courses.map((c) => ({
        courseId: c.id,
        title: c.title,
        enrollments: state.enrollments.filter((e) => e.courseId === c.id).length,
      })),
      enrollmentTrends: [{ month: "May 26", count: state.enrollments.length }],
      recentActivity: state.auditLogs.slice(0, 12),
    } as T;
  }

  if (cleanPath === "/admin/notifications") {
    return {
      notifications: state.notifications.filter((n) => n.recipientType === "ADMIN"),
    } as T;
  }
  if (cleanPath === "/admin/notifications/read-all" && method === "POST") {
    state.notifications.forEach((n) => {
      if (n.recipientType === "ADMIN") n.isRead = true;
    });
    saveDemoState(state);
    return { ok: true } as T;
  }

  // Students
  if (cleanPath === "/admin/students" && method === "GET") {
    const q = (params.get("q") || "").toLowerCase();
    const status = params.get("status") || "";
    const filtered = state.students
      .filter((s) => (!status ? true : s.accountStatus === status))
      .filter((s) =>
        !q
          ? true
          : s.fullName.toLowerCase().includes(q) ||
            s.email.toLowerCase().includes(q) ||
            s.studentCode.toLowerCase().includes(q) ||
            (s.collegeName || "").toLowerCase().includes(q),
      )
      .map(({ password: _p, ...s }) => ({
        ...s,
        enrollments: state.enrollments
          .filter((e) => e.studentId === s.id)
          .map((e) => ({
            ...e,
            course: state.courses.find((c) => c.id === e.courseId),
            batch: state.batches.find((b) => b.id === e.batchId),
          })),
      }));
    return { students: filtered } as T;
  }

  if (cleanPath === "/admin/students" && method === "POST") {
    const created = {
      id: `stu-${Date.now()}`,
      studentCode: `VLN-STU-${Math.floor(100000 + Math.random() * 900000)}`,
      fullName: body.fullName,
      email: String(body.email).toLowerCase(),
      password: body.password || "Student@2026",
      phone: body.phone || "",
      collegeName: body.college || "",
      qualification: body.degree || "B.Com",
      preferredMode: "Classroom (Rajajinagar)",
      accountStatus: "ACTIVE",
      emailVerified: true,
      createdAt: new Date().toISOString(),
    };
    state.students.unshift(created);
    saveDemoState(state);
    return { student: created } as T;
  }

  if (cleanPath.startsWith("/admin/students/") && cleanPath.endsWith("/status")) {
    const id = cleanPath.split("/")[3];
    const stu = state.students.find((s) => s.id === id);
    if (stu) stu.accountStatus = body.status;
    saveDemoState(state);
    return { student: stu } as T;
  }

  if (cleanPath.startsWith("/admin/students/") && cleanPath.endsWith("/enroll")) {
    const studentId = cleanPath.split("/")[3];
    const enr = {
      id: `enr-${Date.now()}`,
      studentId,
      courseId: body.courseId,
      batchId: body.batchId || null,
      status: "ACTIVE",
      registeredAt: new Date().toISOString(),
      enrolledAt: new Date().toISOString(),
    };
    state.enrollments.unshift(enr);
    saveDemoState(state);
    return { enrollment: enr } as T;
  }

  // Courses & Batches
  if (cleanPath === "/admin/courses-full" && method === "GET") {
    return {
      courses: state.courses.map((c) => ({
        ...c,
        _count: {
          enrollments: state.enrollments.filter((e) => e.courseId === c.id).length,
          certificates: state.certificates.filter((cert) => cert.courseId === c.id).length,
        },
      })),
    } as T;
  }

  if (cleanPath === "/admin/courses-full" && method === "POST") {
    const created = {
      id: `course-${Date.now()}`,
      slug: body.slug,
      title: body.title,
      durationHours: Number(body.durationHours || 30),
      durationLabel: `${body.durationHours || 30} Hours`,
      summary: body.summary || "",
      status: "PUBLISHED",
      category: { name: "Certification" },
      modules: [],
    };
    state.courses.unshift(created);
    saveDemoState(state);
    return { course: created } as T;
  }

  if (cleanPath.startsWith("/admin/courses-full/") && cleanPath.endsWith("/duplicate")) {
    const id = cleanPath.split("/")[3];
    const src = state.courses.find((c) => c.id === id);
    if (src) {
      const copy = {
        ...src,
        id: `course-${Date.now()}`,
        slug: `${src.slug}-copy-${Date.now().toString().slice(-4)}`,
        title: `${src.title} (Copy)`,
        status: "DRAFT",
      };
      state.courses.unshift(copy);
      saveDemoState(state);
      return { course: copy } as T;
    }
  }

  if (cleanPath.startsWith("/admin/courses-full/") && method === "PATCH") {
    const id = cleanPath.split("/")[3];
    const course = state.courses.find((c) => c.id === id);
    if (course) Object.assign(course, body);
    saveDemoState(state);
    return { course } as T;
  }

  if (cleanPath === "/admin/batches" && method === "GET") {
    return {
      batches: state.batches.map((b) => ({
        ...b,
        _count: {
          enrollments: state.enrollments.filter((e) => e.batchId === b.id).length,
        },
      })),
    } as T;
  }

  if (cleanPath === "/admin/batches" && method === "POST") {
    const course = state.courses.find((c) => c.id === body.courseId);
    const mentor = state.mentors.find((m) => m.id === body.mentorId);
    const created = {
      id: `batch-${Date.now()}`,
      ...body,
      course: course ? { id: course.id, title: course.title, slug: course.slug } : null,
      mentor: mentor ? { id: mentor.id, fullName: mentor.fullName } : null,
    };
    state.batches.unshift(created);
    saveDemoState(state);
    return { batch: created } as T;
  }

  if (cleanPath.startsWith("/admin/batches/") && method === "DELETE") {
    const id = cleanPath.split("/")[3];
    state.batches = state.batches.filter((b) => b.id !== id);
    saveDemoState(state);
    return { ok: true } as T;
  }

  // Mentors
  if (cleanPath === "/admin/mentors" && method === "GET") {
    return {
      mentors: state.mentors.map((m) => ({
        ...m,
        _count: {
          batches: state.batches.filter((b) => b.mentorId === m.id).length,
        },
      })),
    } as T;
  }

  if (cleanPath === "/admin/mentors" && method === "POST") {
    const created = {
      id: `mentor-${Date.now()}`,
      mentorCode: `VLN-MNT-${Math.floor(1000 + Math.random() * 9000)}`,
      ...body,
      status: "ACTIVE",
      assignments: [],
    };
    state.mentors.unshift(created);
    saveDemoState(state);
    return { mentor: created } as T;
  }

  if (cleanPath.startsWith("/admin/mentors/") && cleanPath.endsWith("/assign-course")) {
    const mentorId = cleanPath.split("/")[3];
    const mentor = state.mentors.find((m) => m.id === mentorId);
    const course = state.courses.find((c) => c.id === body.courseId);
    if (mentor && course) {
      mentor.assignments = mentor.assignments || [];
      if (!mentor.assignments.some((a: any) => a.courseId === course.id)) {
        mentor.assignments.push({
          courseId: course.id,
          course: { id: course.id, title: course.title },
        });
      }
      saveDemoState(state);
    }
    return { ok: true } as T;
  }

  // Visual Editor & Media
  if (cleanPath === "/admin/editor/pages") {
    return {
      published: state.siteContent,
      drafts: [],
      versions: state.siteVersions,
    } as T;
  }

  if (cleanPath === "/admin/editor/draft" && method === "PUT") {
    return { draft: body } as T;
  }

  if (cleanPath === "/admin/editor/publish" && method === "POST") {
    const existing = state.siteContent.find((s) => s.key === body.key);
    if (existing) existing.content = body.content;
    else state.siteContent.push({ key: body.key, section: body.pageKey, content: body.content });
    const ver = {
      id: `ver-${Date.now()}`,
      versionCode: `V-${Date.now().toString().slice(-6)}`,
      summary: body.summary || "Published from Visual Editor",
      publishedByName: currentAdmin?.name || "Admin",
      contentJson: JSON.parse(JSON.stringify(state.siteContent)),
      createdAt: new Date().toISOString(),
    };
    state.siteVersions.unshift(ver);
    saveDemoState(state);
    return { version: ver } as T;
  }

  if (cleanPath.startsWith("/admin/editor/restore/")) {
    return { ok: true } as T;
  }

  if (cleanPath === "/admin/media" && method === "GET") {
    return { media: state.media } as T;
  }

  if (cleanPath === "/admin/media" && method === "POST") {
    const asset = { id: `media-${Date.now()}`, ...body };
    state.media.unshift(asset);
    saveDemoState(state);
    return { asset } as T;
  }

  if (cleanPath.startsWith("/admin/media/") && method === "DELETE") {
    const id = cleanPath.split("/")[3];
    state.media = state.media.filter((m) => m.id !== id);
    saveDemoState(state);
    return { ok: true } as T;
  }

  // Certificates & Templates
  if (cleanPath === "/admin/certificate-templates" && method === "GET") {
    return { templates: state.certificateTemplates } as T;
  }
  if (cleanPath === "/admin/certificate-templates" && method === "POST") {
    const tpl = { id: `tpl-${Date.now()}`, ...body };
    state.certificateTemplates.unshift(tpl);
    saveDemoState(state);
    return { template: tpl } as T;
  }
  if (cleanPath === "/admin/certificates-full" && method === "GET") {
    return {
      certificates: state.certificates.map((c) => ({
        ...c,
        student: state.students.find((s) => s.id === c.studentId),
      })),
    } as T;
  }
  if (cleanPath === "/admin/certificates-full/issue" && method === "POST") {
    const stu = state.students.find((s) => s.id === body.studentId);
    const course = state.courses.find((c) => c.id === body.courseId);
    const cert = {
      id: `cert-${Date.now()}`,
      certificateId: `VLN-2026-${Math.floor(100000 + Math.random() * 900000)}`,
      studentId: stu?.id,
      courseId: course?.id,
      recipientName: stu?.fullName || "Student",
      programmeTitle: course?.title || "VLearnin Certification",
      programmeDuration: course?.durationLabel || "30 Hours",
      grade: body.grade || "Merit",
      issueDate: new Date().toISOString(),
      issuingAuthority: body.instructorName || "VLearnin Academic Board",
      status: "ACTIVE",
    };
    state.certificates.unshift(cert);
    saveDemoState(state);
    return { certificate: cert } as T;
  }
  if (cleanPath.startsWith("/admin/certificates-full/") && cleanPath.endsWith("/revoke")) {
    const id = cleanPath.split("/")[3];
    const cert = state.certificates.find((c) => c.id === id);
    if (cert) cert.status = "REVOKED";
    saveDemoState(state);
    return { certificate: cert } as T;
  }
  if (cleanPath.startsWith("/admin/certificates-full/") && cleanPath.endsWith("/reissue")) {
    const id = cleanPath.split("/")[3];
    const cert = state.certificates.find((c) => c.id === id);
    if (cert) cert.status = "ACTIVE";
    saveDemoState(state);
    return { certificate: cert } as T;
  }

  // Backup & Access
  if (cleanPath === "/admin/backup/history") {
    return { backups: state.backups, imports: [] } as T;
  }
  if (cleanPath === "/admin/backup/export-json" && method === "POST") {
    const json = JSON.stringify({ schemaVersion: "2.0", exportedAt: new Date().toISOString(), data: state }, null, 2);
    state.backups.unshift({
      id: `bkp-${Date.now()}`,
      backupType: "JSON_FULL",
      fileName: `VLearnin-Backup-${new Date().toISOString().slice(0, 10)}.json`,
      checksum: "demo-sha256",
      status: "SUCCESS",
      createdByName: currentAdmin?.name || "Admin",
      createdAt: new Date().toISOString(),
    });
    saveDemoState(state);
    return new Response(json, { headers: { "content-type": "application/json" } }) as unknown as T;
  }
  if (cleanPath === "/admin/backup/export-xlsx" && method === "POST") {
    const csv = ["StudentCode,FullName,Email,Status", ...state.students.map((s) => `${s.studentCode},"${s.fullName}",${s.email},${s.accountStatus}`)].join("\n");
    return new Response(csv, { headers: { "content-type": "text/csv" } }) as unknown as T;
  }
  if (cleanPath === "/admin/backup/restore-json/preview") {
    return { valid: true, exportedAt: new Date().toISOString() } as T;
  }
  if (cleanPath === "/admin/backup/restore-json/apply") {
    return { ok: true, message: "Demo backup restore completed." } as T;
  }

  if (cleanPath === "/admin/creators" && method === "GET") {
    return {
      creators: [
        {
          id: "crt-demo-1",
          creatorCode: "VLN-CRT-1001",
          fullName: "Ananya Rao",
          email: "creator.demo@vlearnin.example",
          designation: "Lead AI & Analytics Instructor",
          expertise: "Generative AI, Power BI & Business Analytics",
          photoUrl: "/images/domain-analytics.jpg",
          approvalStatus: "ACTIVE",
        },
        {
          id: "crt-demo-2",
          creatorCode: "VLN-CRT-1002",
          fullName: "VLearnin Content Creator",
          email: "creator@vlearnin.com",
          designation: "Senior Curriculum Designer",
          expertise: "Corporate Finance & Digital Growth",
          photoUrl: "/images/hero-3.jpg",
          approvalStatus: "ACTIVE",
        },
      ],
    } as T;
  }

  if (cleanPath === "/admin/approvals" && method === "GET") {
    return {
      submissions: (state.submissions || [])
        .filter((sub: any) => sub.status !== "REJECTED")
        .map((sub: any) => ({
          ...sub,
          course: state.courses.find((c) => c.id === sub.courseId) || sub.course,
        })),
    } as T;
  }

  if (cleanPath.startsWith("/admin/approvals/") && cleanPath.endsWith("/approve") && method === "POST") {
    const subId = cleanPath.split("/")[3];
    const sub = (state.submissions || []).find((s: any) => s.id === subId);
    if (sub) {
      const nextStatus = body?.publishNow ? "PUBLISHED" : "APPROVED";
      sub.status = nextStatus;
      sub.adminSummary = body?.publishNow ? "Approved & Published" : "Approved";
      const course = state.courses.find((c) => c.id === sub.courseId);
      if (course) {
        course.approvalStatus = nextStatus;
        if (body?.publishNow) course.status = "PUBLISHED";
      }
      saveDemoState(state);
    }
    return { ok: true } as T;
  }

  if (cleanPath.startsWith("/admin/approvals/") && cleanPath.endsWith("/request-changes") && method === "POST") {
    const subId = cleanPath.split("/")[3];
    const sub = (state.submissions || []).find((s: any) => s.id === subId);
    if (sub) {
      sub.status = "CHANGES_REQUESTED";
      sub.adminSummary = body.summary;
      sub.feedbackItems = sub.feedbackItems || [];
      sub.feedbackItems.unshift({
        id: `fb-${Date.now()}`,
        targetType: body.targetType || "COURSE",
        severity: "CHANGES_REQUESTED",
        comment: body.comment || body.summary,
        isResolved: false,
      });
      const course = state.courses.find((c) => c.id === sub.courseId);
      if (course) course.approvalStatus = "CHANGES_REQUESTED";
      saveDemoState(state);
    }
    return { ok: true } as T;
  }

  if (cleanPath.startsWith("/admin/approvals/") && cleanPath.endsWith("/reject") && method === "POST") {
    const subId = cleanPath.split("/")[3];
    const sub = (state.submissions || []).find((s: any) => s.id === subId);
    if (sub) {
      sub.status = "REJECTED";
      sub.adminSummary = body?.summary || "Rejected";
      const course = state.courses.find((c) => c.id === sub.courseId);
      if (course) course.approvalStatus = "REJECTED";
      state.submissions = (state.submissions || []).filter((s: any) => s.id !== subId);
      saveDemoState(state);
    }
    return { ok: true } as T;
  }

  if (cleanPath === "/admin/access/users" && method === "GET") {
    return {
      users: state.adminUsers.map(({ password: _p, ...u }) => u),
    } as T;
  }
  if (cleanPath === "/admin/access/users" && method === "POST") {
    const created = {
      id: `adm-${Date.now()}`,
      email: String(body.email).toLowerCase(),
      name: body.name,
      password: body.password || "Admin@2026",
      role: body.role || "COURSE_MANAGER",
      permissions: ["DASHBOARD_VIEW", "COURSES_READ", "COURSES_WRITE"],
      accountStatus: "ACTIVE",
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    state.adminUsers.unshift(created);
    saveDemoState(state);
    return { user: created } as T;
  }
  if (cleanPath.startsWith("/admin/access/users/") && method === "PATCH") {
    const id = cleanPath.split("/")[4];
    const u = state.adminUsers.find((x) => x.id === id);
    if (u) Object.assign(u, body);
    saveDemoState(state);
    return { user: u } as T;
  }
  if (cleanPath === "/admin/profile" && method === "PATCH") {
    return { profile: { ...currentAdmin, ...body } } as T;
  }

  return {} as T;
}

export function handleDemoStudentRequest<T = any>(
  path: string,
  init: RequestInit = {},
): T {
  const method = (init.method || "GET").toUpperCase();
  const body =
    typeof init.body === "string" && init.body ? JSON.parse(init.body) : {};
  const state = getDemoState();
  const currentStudent = getDemoStudentSession();

  if (path === "/student/auth/login" && method === "POST") {
    return demoStudentLogin(body.email, body.password) as T;
  }
  if (path === "/student/auth/register" && method === "POST") {
    return demoStudentRegister(body) as T;
  }
  if (path === "/student/auth/forgot-password" && method === "POST") {
    return {
      ok: true,
      message: "Demo mode: use student@vlearnin.com / Student@2026 to sign in.",
    } as T;
  }
  if (path === "/student/me") {
    if (!currentStudent) throw new Error("Student authentication required");
    const unread = state.notifications.filter(
      (n) => n.recipientType === "STUDENT" && n.recipientId === currentStudent.id && !n.isRead,
    ).length;
    return { student: currentStudent, unreadNotifications: unread } as T;
  }
  if (path === "/student/profile" && method === "PATCH") {
    const stu = state.students.find((s) => s.id === currentStudent?.id);
    if (stu) {
      if (body.fullName !== undefined) stu.fullName = body.fullName;
      if (body.displayName !== undefined) stu.displayName = body.displayName;
      if (body.phone !== undefined) stu.phone = body.phone;
      if (body.city !== undefined) stu.city = body.city;
      if (body.college !== undefined) stu.collegeName = body.college;
      if (body.degree !== undefined) stu.qualification = body.degree;
      if (body.preferredMode !== undefined) stu.preferredMode = body.preferredMode;
      saveDemoState(state);
      const { password: _p, ...safe } = stu;
      const updated = { ...safe, role: "STUDENT" as const };
      window.localStorage.setItem("vlearnin_demo_student_session", JSON.stringify(updated));
      return { student: updated } as T;
    }
  }
  if (path === "/student/change-password" && method === "POST") {
    return { ok: true, message: "Password updated in demo session." } as T;
  }
  if (path === "/student/enroll" && method === "POST") {
    if (!currentStudent) throw new Error("Student authentication required");
    const course = state.courses.find(
      (c) => c.id === body.courseId || c.slug === body.courseSlug,
    );
    if (!course) throw new Error("Course not found");
    const existing = state.enrollments.find(
      (e) => e.studentId === currentStudent.id && e.courseId === course.id,
    );
    if (existing) {
      return {
        alreadyEnrolled: true,
        enrollment: existing,
        message: `You are already registered for ${course.title}.`,
      } as T;
    }
    const batch = state.batches.find((b) => b.courseId === course.id) || null;
    const enr = {
      id: `enr-${Date.now()}`,
      studentId: currentStudent.id,
      courseId: course.id,
      batchId: batch?.id || null,
      batchCode: batch?.batchCode || null,
      learningMode: "Classroom (Rajajinagar)",
      status: batch ? "ACTIVE" : "REGISTERED",
      registeredAt: new Date().toISOString(),
      enrolledAt: new Date().toISOString(),
    };
    state.enrollments.unshift(enr);
    saveDemoState(state);
    return {
      alreadyEnrolled: false,
      enrollment: enr,
      message: `Successfully registered for ${course.title}.`,
    } as T;
  }
  if (path === "/student/courses") {
    const list = state.enrollments
      .filter((e) => e.studentId === currentStudent?.id)
      .map((e) => {
        const course = state.courses.find((c) => c.id === e.courseId);
        const batch = state.batches.find((b) => b.id === e.batchId) || null;
        const cert =
          state.certificates.find(
            (c) => c.studentId === currentStudent?.id && c.courseId === e.courseId,
          ) || null;
        return { ...e, course, batch, certificate: cert };
      });
    return { enrollments: list } as T;
  }
  if (path === "/student/certificates") {
    const list = state.certificates.filter((c) => c.studentId === currentStudent?.id);
    return { certificates: list } as T;
  }
  if (path.startsWith("/student/learning/")) {
    const courseId = path.split("/")[3];
    const enr = state.enrollments.find(
      (e) =>
        e.studentId === currentStudent?.id &&
        (e.courseId === courseId ||
          state.courses.find((c) => c.id === e.courseId)?.slug === courseId),
    );
    const course =
      state.courses.find((c) => c.id === enr?.courseId) || state.courses[0];
    const modules = (course.modules || []).map((m: any) => ({
      ...m,
      lessons:
        Array.isArray(m.lessons) && m.lessons.length > 0
          ? m.lessons
          : [
              {
                id: `${m.id}-l1`,
                lessonNumber: 1,
                title: `${m.title} — Concept Walkthrough`,
                lessonType: "VIDEO",
                description: m.summary || "Practical walkthrough session.",
                videoUrl:
                  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
                durationSeconds: 720,
              },
              {
                id: `${m.id}-l2`,
                lessonNumber: 2,
                title: `${m.title} — Applied Lab Exercise`,
                lessonType: "TEXT",
                description: "Hands-on practical checklist & template.",
                contentBody: `Complete the practical lab for ${m.title}.`,
                durationSeconds: 480,
              },
            ],
    }));
    const progress = (state as any).demoProgress || [];
    const totalLessons = modules.reduce((s: number, m: any) => s + m.lessons.length, 0);
    const completedCount = progress.filter((p: any) => p.completed && p.courseId === course.id).length;
    const quizAttempts = ((state as any).demoQuizAttempts || []).filter(
      (a: any) => a.studentId === currentStudent?.id && a.courseId === course.id,
    );
    const asgSubs = ((state as any).demoAssignmentSubmissions || []).filter(
      (s: any) => s.studentId === currentStudent?.id && s.courseId === course.id,
    );
    return {
      enrollment: {
        ...(enr || { id: "demo-enr", courseId: course.id, status: "ACTIVE" }),
        course: { ...course, modules },
      },
      completionPercent: totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0,
      completedLessonCount: completedCount,
      totalLessonCount: totalLessons,
      progress,
      assignments: [
        {
          id: `asg-${course.id}`,
          title: `${course.title} — Applied Capstone`,
          instructions: "Submit your completed project workbook or presentation link.",
          submission: asgSubs[0] || null,
        },
      ],
      quizzes: [
        {
          id: `quiz-${course.id}`,
          title: `${course.title} — Readiness Assessment`,
          passingScore: 70,
          questionsJson: [
            {
              id: "q1",
              prompt: "Which approach best aligns with VLearnin's 30-hour model?",
              options: ["Theory only", "Applied project + mentorship", "Memorization", "None"],
              correctIndex: 1,
            },
          ],
          attempts: quizAttempts,
        },
      ],
      certificate:
        state.certificates.find(
          (c) => c.studentId === currentStudent?.id && c.courseId === course.id,
        ) || null,
    } as T;
  }
  if (path === "/student/progress" && method === "POST") {
    const progress = ((state as any).demoProgress = (state as any).demoProgress || []);
    const existing = progress.find((p: any) => p.lessonId === body.lessonId);
    if (existing) {
      existing.completed = Boolean(body.completed);
      existing.lastPositionSeconds = Number(body.lastPositionSeconds || 0);
    } else {
      progress.push({
        lessonId: body.lessonId,
        courseId: body.courseId,
        completed: Boolean(body.completed),
        lastPositionSeconds: Number(body.lastPositionSeconds || 0),
      });
    }
    saveDemoState(state);
    return { progress: existing || progress[progress.length - 1] } as T;
  }
  if (path.startsWith("/student/quizzes/") && path.endsWith("/submit")) {
    const quizId = path.split("/")[3];
    const courseId = quizId.replace(/^quiz-/, "");
    const answers = body?.answers || {};
    const selected = answers.q1 ?? answers["0"];
    const correct = selected === 1 ? 1 : 0;
    const score = selected === undefined ? 0 : correct === 1 ? 100 : 0;
    const passed = score >= 70;
    const attempts = ((state as any).demoQuizAttempts =
      (state as any).demoQuizAttempts || []);
    attempts.unshift({
      id: `att-${Date.now()}`,
      quizId,
      courseId,
      studentId: currentStudent?.id,
      score,
      passed,
      submittedAt: new Date().toISOString(),
    });
    saveDemoState(state);
    return { score, passed, correct, total: 1 } as T;
  }
  if (path.startsWith("/student/assignments/") && path.endsWith("/submit")) {
    const asgId = path.split("/")[3];
    const courseId = asgId.replace(/^asg-/, "");
    const subs = ((state as any).demoAssignmentSubmissions =
      (state as any).demoAssignmentSubmissions || []);
    const submission = {
      id: `asub-${Date.now()}`,
      assignmentId: asgId,
      courseId,
      studentId: currentStudent?.id,
      status: "SUBMITTED",
      submissionUrl: body?.submissionUrl || "",
      notes: body?.notes || "",
      submittedAt: new Date().toISOString(),
    };
    subs.unshift(submission);
    saveDemoState(state);
    return { submission } as T;
  }
  if (path === "/student/certificates/generate" && method === "POST") {
    if (!currentStudent) throw new Error("Student session required.");
    const course = state.courses.find((c) => c.id === body?.courseId);
    if (!course) throw new Error("Course not found.");
    const totalLessons = (course.modules || []).reduce(
      (s: number, m: any) =>
        s + (Array.isArray(m.lessons) && m.lessons.length > 0 ? m.lessons.length : 2),
      0,
    );
    const progress = ((state as any).demoProgress || []).filter(
      (p: any) => p.completed && p.courseId === course.id,
    );
    if (totalLessons > 0 && progress.length < totalLessons) {
      throw new Error("Please complete all course lessons before generating your certificate.");
    }
    const passedQuiz = ((state as any).demoQuizAttempts || []).some(
      (a: any) =>
        a.studentId === currentStudent.id && a.courseId === course.id && a.passed,
    );
    if (!passedQuiz) {
      throw new Error("Please pass the course assessment before generating your certificate.");
    }
    let cert = state.certificates.find(
      (c) => c.studentId === currentStudent.id && c.courseId === course.id,
    );
    if (!cert) {
      cert = {
        id: `cert-${Date.now()}`,
        certificateId: `VLN-CERT-${new Date().getFullYear()}-${String(
          state.certificates.length + 1,
        ).padStart(4, "0")}`,
        studentId: currentStudent.id,
        courseId: course.id,
        recipientName: currentStudent.fullName,
        programmeTitle: course.title,
        programmeDuration: course.durationLabel || `${course.durationHours || 30} Hours`,
        grade: "Merit",
        status: "ACTIVE",
        issueDate: new Date().toISOString(),
        issuingAuthority: "VLearnin Academic Board, Bengaluru",
      };
      state.certificates.unshift(cert);
      const enr = state.enrollments.find(
        (e) => e.studentId === currentStudent.id && e.courseId === course.id,
      );
      if (enr) enr.status = "COMPLETED";
      state.notifications.unshift({
        id: `notif-${Date.now()}`,
        recipientType: "STUDENT",
        recipientId: currentStudent.id,
        title: `Certificate Issued: ${course.title}`,
        message: `Certificate ${cert.certificateId} is ready to download.`,
        category: "SUCCESS",
        isRead: false,
        createdAt: new Date().toISOString(),
      });
      saveDemoState(state);
    }
    return { certificate: cert } as T;
  }
  if (path === "/student/notifications") {
    return {
      notifications: state.notifications.filter(
        (n) => n.recipientType === "STUDENT" && n.recipientId === currentStudent?.id,
      ),
    } as T;
  }
  if (path === "/student/notifications/read-all") {
    state.notifications.forEach((n) => {
      if (n.recipientType === "STUDENT" && n.recipientId === currentStudent?.id) n.isRead = true;
    });
    saveDemoState(state);
    return { ok: true } as T;
  }
  return {} as T;
}
