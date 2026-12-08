"use client";

import {
  demoAdminLogin,
  demoStudentLogin,
  demoStudentRegister,
  getDemoAdminSession,
  getDemoState,
  getDemoStudentSession,
  saveDemoState,
  validatePublicDiscountOrReferral,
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
    const activeBatches = state.batches.filter((b) => ["ACTIVE", "OPEN"].includes(b.status)).length;
    const completedTrainees = (state.trainees || []).filter((t) => t.completionStatus === "COMPLETED").length;
    const pendingEnquiries = (state.enquiries || []).filter((e) => !["CONVERTED", "CLOSED"].includes(e.status)).length;
    const activeDiscounts = (state.discounts || []).filter((d) => d.isActive).length;
    const vendorReferrals = (state.vendorReferrals || []).length;
    const totalRevenue = state.enrollments.reduce((s, e) => s + Number(e.finalFee ?? 5000), 0);
    return {
      metrics: {
        totalStudents: state.students.length,
        activeStudents: state.students.filter((s) => s.accountStatus === "ACTIVE").length,
        publishedCourses: state.courses.filter((c) => c.status === "PUBLISHED").length,
        totalCourses: state.courses.length,
        totalBatches: state.batches.length,
        activeBatches,
        activeEnrollments: state.enrollments.filter((e) =>
          ["ACTIVE", "REGISTERED", "UPCOMING"].includes(e.status),
        ).length,
        totalEnrollments: state.enrollments.length,
        completedTrainees,
        totalMentors: state.mentors.filter((m) => m.status === "ACTIVE").length,
        activeCertificates: state.certificates.filter((c) => c.status === "ACTIVE").length,
        revokedCertificates: state.certificates.filter((c) => c.status === "REVOKED").length,
        pendingEnquiries,
        activeDiscounts,
        vendorReferrals,
        totalRevenue,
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
    const seq = String(state.students.length + 1).padStart(4, "0");
    const created = {
      id: `stu-${Date.now()}`,
      studentCode: `VL-STU-2026-${seq}`,
      referenceId: `VL-REF-${seq}`,
      vendorId: null,
      referralCodeUsed: null,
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
  if ((cleanPath === "/admin/courses-full" || cleanPath === "/admin/courses") && method === "GET") {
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

  if ((cleanPath === "/admin/courses-full" || cleanPath === "/admin/courses") && method === "POST") {
    const title = String(body.title || "Untitled Course").trim();
    const slug =
      body.slug ||
      `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Date.now().toString().slice(-4)}`;
    const created = {
      id: `course-${Date.now()}`,
      slug,
      title,
      categoryId: body.categoryId || "ai-business-intelligence",
      durationHours: Number(body.durationHours || 30),
      durationLabel: `${body.durationHours || 30} Hours`,
      feeAmount: Number(body.feeAmount ?? 5000),
      level: body.level || "Beginner",
      summary: body.summary || "",
      overview: body.overview || "",
      idealFor: body.idealFor || "Undergraduate & Postgraduate Students",
      imageUrl: body.imageUrl || "/images/course-ai-commerce.jpg",
      status: body.status || "DRAFT",
      category: { name: body.categoryId || "Certification" },
      modules: Array.isArray(body.modules)
        ? body.modules
        : [
            {
              id: `mod-${Date.now()}`,
              moduleNumber: 1,
              title: "Module 1: Core Foundations",
              durationHours: 6,
              summary: "Foundational concepts and practical walkthrough.",
              lessons: [],
            },
          ],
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

  if ((cleanPath.startsWith("/admin/courses-full/") || cleanPath.startsWith("/admin/courses/")) && method === "PATCH") {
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

  // ==========================================
  // V3 ADMIN 6-STEP COURSE BUILDER & PUBLISH
  // ==========================================
  if (cleanPath.startsWith("/admin/v3/courses/") && cleanPath.endsWith("/modules/reorder") && method === "POST") {
    const courseId = cleanPath.split("/")[4];
    const course = state.courses.find((c) => c.id === courseId);
    const orderedIds: string[] = body.moduleIds || [];
    if (course && Array.isArray(course.modules)) {
      const map = new Map(course.modules.map((m: any) => [m.id, m]));
      const reordered = orderedIds.map((id, i) => {
        const m: any = map.get(id);
        return m ? { ...m, moduleNumber: i + 1 } : null;
      }).filter(Boolean);
      const remaining = course.modules.filter((m: any) => !orderedIds.includes(m.id));
      course.modules = [...reordered, ...remaining].map((m: any, i: number) => ({ ...m, moduleNumber: i + 1 }));
      saveDemoState(state);
      return { modules: course.modules } as T;
    }
  }

  if (cleanPath.startsWith("/admin/v3/courses/") && cleanPath.endsWith("/modules") && method === "POST") {
    const courseId = cleanPath.split("/")[4];
    const course = state.courses.find((c) => c.id === courseId);
    if (course) {
      course.modules = course.modules || [];
      const mod = {
        id: `mod-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        moduleNumber: course.modules.length + 1,
        title: body.title || `Module ${course.modules.length + 1}`,
        durationHours: Number(body.durationHours || 6),
        summary: body.summary || "Practical module sessions and exercises.",
        lessons: Array.isArray(body.lessons) ? body.lessons : [],
      };
      course.modules.push(mod);
      saveDemoState(state);
      return { module: mod } as T;
    }
  }

  if (cleanPath.startsWith("/admin/v3/modules/") && cleanPath.endsWith("/lessons") && method === "POST") {
    const moduleId = cleanPath.split("/")[4];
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

  if (cleanPath.startsWith("/admin/v3/modules/") && method === "PATCH") {
    const moduleId = cleanPath.split("/")[4];
    for (const c of state.courses) {
      const mod = (c.modules || []).find((m: any) => m.id === moduleId);
      if (mod) {
        Object.assign(mod, body);
        saveDemoState(state);
        return { module: mod } as T;
      }
    }
  }

  if (cleanPath.startsWith("/admin/v3/modules/") && method === "DELETE") {
    const moduleId = cleanPath.split("/")[4];
    for (const c of state.courses) {
      c.modules = (c.modules || []).filter((m: any) => m.id !== moduleId).map((m: any, i: number) => ({ ...m, moduleNumber: i + 1 }));
    }
    saveDemoState(state);
    return { ok: true } as T;
  }

  if (cleanPath.startsWith("/admin/v3/lessons/") && method === "PATCH") {
    const lessonId = cleanPath.split("/")[4];
    for (const c of state.courses) {
      for (const m of c.modules || []) {
        const les = (m.lessons || []).find((l: any) => l.id === lessonId);
        if (les) {
          Object.assign(les, body);
          saveDemoState(state);
          return { lesson: les } as T;
        }
      }
    }
  }

  if (cleanPath.startsWith("/admin/v3/lessons/") && method === "DELETE") {
    const lessonId = cleanPath.split("/")[4];
    for (const c of state.courses) {
      for (const m of c.modules || []) {
        m.lessons = (m.lessons || []).filter((l: any) => l.id !== lessonId);
      }
    }
    saveDemoState(state);
    return { ok: true } as T;
  }

  if (cleanPath.startsWith("/admin/v3/courses/") && cleanPath.endsWith("/status") && method === "POST") {
    const courseId = cleanPath.split("/")[4];
    const course = state.courses.find((c) => c.id === courseId);
    if (course) {
      course.status = body.status || "PUBLISHED";
      course.approvalStatus = course.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
      saveDemoState(state);
      return { course } as T;
    }
  }

  // ==========================================
  // V3 DISCOUNTS & OFFERS
  // ==========================================
  if (cleanPath === "/admin/v3/discounts" && method === "GET") {
    return { discounts: state.discounts || [] } as T;
  }
  if (cleanPath === "/admin/v3/discounts" && method === "POST") {
    state.discounts = state.discounts || [];
    const created = {
      id: `disc-${Date.now()}`,
      code: String(body.code || `VL-${Date.now().toString().slice(-4)}`).trim().toUpperCase(),
      title: body.title || "Promotional Offer",
      type: body.type || "PERCENTAGE",
      value: Number(body.value || 10),
      courseIds: body.courseIds || [],
      studentId: body.studentId || null,
      startDate: body.startDate || null,
      expiryDate: body.expiryDate || null,
      maxUses: Number(body.maxUses || 100),
      usedCount: 0,
      isActive: body.isActive !== false,
      showBanner: Boolean(body.showBanner),
      bannerText: body.bannerText || "",
      createdAt: new Date().toISOString(),
    };
    state.discounts.unshift(created);
    saveDemoState(state);
    return { discount: created } as T;
  }
  if (cleanPath.startsWith("/admin/v3/discounts/") && method === "PATCH") {
    const id = cleanPath.split("/")[4];
    const disc = (state.discounts || []).find((d) => d.id === id);
    if (disc) Object.assign(disc, body);
    saveDemoState(state);
    return { discount: disc } as T;
  }
  if (cleanPath.startsWith("/admin/v3/discounts/") && method === "DELETE") {
    const id = cleanPath.split("/")[4];
    state.discounts = (state.discounts || []).filter((d) => d.id !== id);
    saveDemoState(state);
    return { ok: true } as T;
  }

  // ==========================================
  // V3 VENDORS & REFERRALS
  // ==========================================
  if (cleanPath === "/admin/v3/vendors" && method === "GET") {
    const vendors = (state.vendors || []).map((v) => ({
      ...v,
      referrals: (state.vendorReferrals || []).filter((r) => r.vendorId === v.id),
    }));
    return { vendors } as T;
  }
  if (cleanPath === "/admin/v3/vendors" && method === "POST") {
    state.vendors = state.vendors || [];
    const num = String(state.vendors.length + 1).padStart(4, "0");
    const created = {
      id: `ven-${Date.now()}`,
      vendorCode: `VL-VEN-${num}`,
      name: body.name || "Partner Vendor",
      email: body.email || "",
      phone: body.phone || "",
      referralCode: String(body.referralCode || `VL-VENDOR${num.slice(-2)}`).trim().toUpperCase(),
      discountPercent: Number(body.discountPercent ?? 10),
      commissionPercent: Number(body.commissionPercent ?? 10),
      status: "ACTIVE",
      createdAt: new Date().toISOString(),
    };
    state.vendors.unshift(created);
    saveDemoState(state);
    return { vendor: created } as T;
  }
  if (cleanPath.startsWith("/admin/v3/vendors/") && cleanPath.endsWith("/assign-student") && method === "POST") {
    const vendorId = cleanPath.split("/")[4];
    const stu = state.students.find((s) => s.id === body.studentId || s.referenceId === body.studentReferenceId);
    if (!stu) throw new Error("Student not found.");
    state.vendorReferrals = state.vendorReferrals || [];
    if (state.vendorReferrals.some((r) => r.studentId === stu.id && r.vendorId === vendorId)) {
      throw new Error("Student is already assigned to this vendor.");
    }
    const refId = stu.referenceId || `VL-REF-${stu.studentCode.slice(-4)}`;
    stu.vendorId = vendorId;
    stu.referenceId = refId;
    const referral = {
      id: `vref-${Date.now()}`,
      vendorId,
      studentId: stu.id,
      studentReferenceId: refId,
      courseId: body.courseId || null,
      enrollmentId: null,
      discountAmount: 0,
      commissionAmount: 0,
      status: "PENDING",
      referredAt: new Date().toISOString(),
    };
    state.vendorReferrals.unshift(referral);
    saveDemoState(state);
    return { referral } as T;
  }
  if (cleanPath.startsWith("/admin/v3/vendors/") && method === "PATCH") {
    const id = cleanPath.split("/")[4];
    const v = (state.vendors || []).find((x) => x.id === id);
    if (v) Object.assign(v, body);
    saveDemoState(state);
    return { vendor: v } as T;
  }
  if (cleanPath.startsWith("/admin/v3/vendors/") && method === "DELETE") {
    const id = cleanPath.split("/")[4];
    state.vendors = (state.vendors || []).filter((x) => x.id !== id);
    saveDemoState(state);
    return { ok: true } as T;
  }

  // ==========================================
  // V3 TRAINEES, ENQUIRIES, ENROLLMENTS, BATCHES
  // ==========================================
  if (cleanPath === "/admin/v3/trainees" && method === "GET") {
    const trainees = (state.trainees || []).map((t) => {
      const stu = state.students.find((s) => s.id === t.studentId);
      const course = state.courses.find((c) => c.id === t.courseId);
      const batch = state.batches.find((b) => b.id === t.batchId);
      return {
        ...t,
        studentName: stu?.fullName || "Student",
        studentCode: stu?.studentCode || "",
        referenceId: stu?.referenceId || "",
        courseTitle: course?.title || "Course",
        batchName: batch?.name || "Unassigned",
      };
    });
    return { trainees } as T;
  }
  if (cleanPath === "/admin/v3/trainees" && method === "POST") {
    state.trainees = state.trainees || [];
    const existing = state.trainees.find(
      (t) => t.studentId === body.studentId && t.courseId === body.courseId,
    );
    if (existing) {
      Object.assign(existing, body);
      saveDemoState(state);
      return { trainee: existing } as T;
    }
    const created = {
      id: `trn-${Date.now()}`,
      studentId: body.studentId,
      courseId: body.courseId,
      batchId: body.batchId || null,
      attendancePercent: Number(body.attendancePercent ?? 100),
      completionStatus: body.completionStatus || "IN_PROGRESS",
      notes: body.notes || "",
    };
    state.trainees.unshift(created);
    saveDemoState(state);
    return { trainee: created } as T;
  }
  if (cleanPath.startsWith("/admin/v3/trainees/") && method === "PATCH") {
    const id = cleanPath.split("/")[4];
    const t = (state.trainees || []).find((x) => x.id === id);
    if (t) Object.assign(t, body);
    saveDemoState(state);
    return { trainee: t } as T;
  }

  if (cleanPath === "/admin/v3/enquiries" && method === "GET") {
    return { enquiries: state.enquiries || [] } as T;
  }
  if (cleanPath === "/admin/v3/enquiries" && method === "POST") {
    state.enquiries = state.enquiries || [];
    const course = state.courses.find((c) => c.id === body.courseId);
    const created = {
      id: `enq-${Date.now()}`,
      studentId: body.studentId || null,
      name: body.name || "Prospective Learner",
      email: body.email || "",
      phone: body.phone || "",
      courseId: body.courseId || null,
      courseTitle: course?.title || body.courseTitle || "General Enquiry",
      subject: body.subject || "Course Enquiry",
      message: body.message || "",
      status: body.status || "NEW",
      adminResponse: body.adminResponse || "",
      internalNote: body.internalNote || "",
      followUpDate: body.followUpDate || "",
      createdAt: new Date().toISOString(),
    };
    state.enquiries.unshift(created);
    saveDemoState(state);
    return { enquiry: created } as T;
  }
  if (cleanPath.startsWith("/admin/v3/enquiries/") && cleanPath.endsWith("/convert") && method === "POST") {
    const id = cleanPath.split("/")[4];
    const enq = (state.enquiries || []).find((x) => x.id === id);
    if (enq) {
      enq.status = "CONVERTED";
      saveDemoState(state);
      return { enquiry: enq } as T;
    }
  }
  if (cleanPath.startsWith("/admin/v3/enquiries/") && method === "PATCH") {
    const id = cleanPath.split("/")[4];
    const enq = (state.enquiries || []).find((x) => x.id === id);
    if (enq) Object.assign(enq, body);
    saveDemoState(state);
    return { enquiry: enq } as T;
  }
  if (cleanPath.startsWith("/admin/v3/enquiries/") && method === "DELETE") {
    const id = cleanPath.split("/")[4];
    state.enquiries = (state.enquiries || []).filter((x) => x.id !== id);
    saveDemoState(state);
    return { ok: true } as T;
  }

  if (cleanPath === "/admin/v3/enrollments" && method === "GET") {
    const enrollments = state.enrollments.map((e) => ({
      ...e,
      student: state.students.find((s) => s.id === e.studentId) || null,
      course: state.courses.find((c) => c.id === e.courseId) || null,
      batch: state.batches.find((b) => b.id === e.batchId) || null,
    }));
    return { enrollments } as T;
  }
  if (cleanPath === "/admin/v3/enrollments" && method === "POST") {
    const course = state.courses.find((c) => c.id === body.courseId);
    const originalFee = Number(body.originalFee ?? course?.feeAmount ?? 5000);
    const discountAmount = Number(body.discountAmount ?? 0);
    const finalFee = Math.max(0, originalFee - discountAmount);
    const enr = {
      id: `enr-${Date.now()}`,
      studentId: body.studentId,
      courseId: body.courseId,
      batchId: body.batchId || null,
      learningMode: body.learningMode || "Classroom (Rajajinagar)",
      originalFee,
      discountCode: body.discountCode || null,
      discountAmount,
      finalFee,
      paymentStatus: body.paymentStatus || (finalFee === 0 ? "FREE" : "VERIFIED"),
      vendorId: body.vendorId || null,
      referralCode: body.referralCode || null,
      status: body.status || "ACTIVE",
      registeredAt: new Date().toISOString(),
      enrolledAt: new Date().toISOString(),
    };
    state.enrollments.unshift(enr);
    saveDemoState(state);
    return { enrollment: enr } as T;
  }
  if (cleanPath.startsWith("/admin/v3/enrollments/") && method === "PATCH") {
    const id = cleanPath.split("/")[4];
    const enr = state.enrollments.find((e) => e.id === id);
    if (enr) Object.assign(enr, body);
    saveDemoState(state);
    return { enrollment: enr } as T;
  }
  if (cleanPath.startsWith("/admin/v3/enrollments/") && method === "DELETE") {
    const id = cleanPath.split("/")[4];
    state.enrollments = state.enrollments.filter((e) => e.id !== id);
    saveDemoState(state);
    return { ok: true } as T;
  }

  if (cleanPath === "/admin/v3/batches" && method === "GET") {
    const batches = state.batches.map((b) => ({
      ...b,
      course: state.courses.find((c) => c.id === b.courseId) || null,
      mentor: state.mentors.find((m) => m.id === b.mentorId) || null,
      enrolledCount: state.enrollments.filter((e) => e.batchId === b.id).length,
    }));
    return { batches } as T;
  }
  if (cleanPath === "/admin/v3/batches" && method === "POST") {
    const created = {
      id: `bat-${Date.now()}`,
      batchCode: `VLN-BAT-${String(state.batches.length + 1).padStart(3, "0")}`,
      name: body.name || "New Batch",
      courseId: body.courseId || state.courses[0]?.id,
      mentorId: body.mentorId || null,
      schedule: body.schedule || "Sat & Sun · 10 AM - 1 PM",
      learningMode: body.learningMode || "Classroom (Rajajinagar)",
      capacity: Number(body.capacity || 25),
      startDate: body.startDate || null,
      expectedEndDate: body.expectedEndDate || null,
      status: body.status || "UPCOMING",
    };
    state.batches.unshift(created);
    saveDemoState(state);
    return { batch: created } as T;
  }
  if (cleanPath.startsWith("/admin/v3/batches/") && method === "PATCH") {
    const id = cleanPath.split("/")[4];
    const b = state.batches.find((x) => x.id === id);
    if (b) Object.assign(b, body);
    saveDemoState(state);
    return { batch: b } as T;
  }
  if (cleanPath.startsWith("/admin/v3/batches/") && method === "DELETE") {
    const id = cleanPath.split("/")[4];
    state.batches = state.batches.filter((x) => x.id !== id);
    saveDemoState(state);
    return { ok: true } as T;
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
      (e) => e.studentId === currentStudent.id && e.courseId === course.id && e.status !== "CANCELLED",
    );
    if (existing) {
      return {
        alreadyEnrolled: true,
        enrollment: existing,
        message: `You are already enrolled in ${course.title}.`,
      } as T;
    }
    const originalFee = Number(course.feeAmount ?? 5000);
    let discountAmount = 0;
    let appliedCode: string | null = null;
    let vendorId: string | null = null;
    const rawCode = String(body.discountCode || body.referralCode || "").trim().toUpperCase();
    if (rawCode) {
      const disc = (state.discounts || []).find((d) => d.code === rawCode && d.isActive);
      const ven = (state.vendors || []).find((v) => v.referralCode === rawCode && v.status === "ACTIVE");
      if (disc) {
        discountAmount =
          disc.type === "FIXED"
            ? Math.min(originalFee, Number(disc.value || 0))
            : Math.round((originalFee * Number(disc.value || 0)) / 100);
        disc.usedCount = Number(disc.usedCount || 0) + 1;
        appliedCode = disc.code;
      } else if (ven) {
        discountAmount = Math.round((originalFee * Number(ven.discountPercent || 0)) / 100);
        vendorId = ven.id;
        appliedCode = ven.referralCode;
      }
    }
    const finalFee = Math.max(0, originalFee - discountAmount);
    const paymentStatus = finalFee === 0 ? "FREE" : body.paymentVerified ? "VERIFIED" : "PENDING";
    const batch = state.batches.find((b) => b.courseId === course.id) || null;
    const enr = {
      id: `enr-${Date.now()}`,
      studentId: currentStudent.id,
      courseId: course.id,
      batchId: batch?.id || null,
      batchCode: batch?.batchCode || null,
      learningMode: body.learningMode || "Classroom (Rajajinagar)",
      originalFee,
      discountCode: appliedCode,
      discountAmount,
      finalFee,
      paymentStatus,
      vendorId,
      referralCode: vendorId ? appliedCode : null,
      status: paymentStatus === "PENDING" ? "REGISTERED" : batch ? "ACTIVE" : "ACTIVE",
      registeredAt: new Date().toISOString(),
      enrolledAt: new Date().toISOString(),
    };
    state.enrollments.unshift(enr);
    state.trainees = state.trainees || [];
    if (!state.trainees.some((t) => t.studentId === currentStudent.id && t.courseId === course.id)) {
      state.trainees.unshift({
        id: `trn-${Date.now()}`,
        studentId: currentStudent.id,
        courseId: course.id,
        batchId: batch?.id || null,
        attendancePercent: 100,
        completionStatus: "IN_PROGRESS",
        notes: "",
      });
    }
    if (vendorId) {
      state.vendorReferrals = state.vendorReferrals || [];
      const ven = (state.vendors || []).find((v) => v.id === vendorId);
      const stu = state.students.find((s) => s.id === currentStudent.id);
      state.vendorReferrals.unshift({
        id: `vref-${Date.now()}`,
        vendorId,
        studentId: currentStudent.id,
        studentReferenceId: stu?.referenceId || `VL-REF-${currentStudent.studentCode?.slice(-4) || "0001"}`,
        courseId: course.id,
        enrollmentId: enr.id,
        discountAmount,
        commissionAmount: Math.round((finalFee * Number(ven?.commissionPercent || 10)) / 100),
        status: "CONVERTED",
        referredAt: new Date().toISOString(),
      });
    }
    saveDemoState(state);
    return {
      alreadyEnrolled: false,
      enrollment: enr,
      message: `Successfully enrolled in ${course.title}.`,
    } as T;
  }
  if (path === "/student/enquiries" && method === "GET") {
    return {
      enquiries: (state.enquiries || []).filter((e) => e.studentId === currentStudent?.id),
    } as T;
  }
  if (path === "/student/enquiries" && method === "POST") {
    if (!currentStudent) throw new Error("Student authentication required");
    state.enquiries = state.enquiries || [];
    const course = state.courses.find((c) => c.id === body.courseId);
    const created = {
      id: `enq-${Date.now()}`,
      studentId: currentStudent.id,
      name: currentStudent.fullName,
      email: currentStudent.email,
      phone: currentStudent.phone || "",
      courseId: body.courseId || null,
      courseTitle: course?.title || body.courseTitle || "General Enquiry",
      subject: body.subject || "Course Enquiry",
      message: body.message || "",
      status: "NEW",
      adminResponse: "",
      createdAt: new Date().toISOString(),
    };
    state.enquiries.unshift(created);
    saveDemoState(state);
    return { enquiry: created } as T;
  }
  if (path === "/student/trainees" && method === "GET") {
    const myBatchIds = new Set(
      state.enrollments
        .filter((e) => e.studentId === currentStudent?.id && e.batchId)
        .map((e) => e.batchId),
    );
    const list = (state.trainees || [])
      .filter((t) => t.batchId && myBatchIds.has(t.batchId))
      .map((t) => {
        const stu = state.students.find((s) => s.id === t.studentId);
        const batch = state.batches.find((b) => b.id === t.batchId);
        const mentor = state.mentors.find((m) => m.id === batch?.mentorId);
        const course = state.courses.find((c) => c.id === t.courseId);
        // Protect private personal info: never expose email, phone, or password
        return {
          id: t.id,
          studentCode: stu?.studentCode || "",
          displayName: stu?.fullName || "Learner",
          courseTitle: course?.title || "",
          batchName: batch?.name || "",
          schedule: batch?.schedule || "",
          mentorName: mentor?.fullName || "VLearnin Faculty",
          completionStatus: t.completionStatus,
        };
      });
    return { trainees: list } as T;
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
  if (path.startsWith("/student/enrollments/") && path.endsWith("/pay") && method === "POST") {
    if (!currentStudent) throw new Error("Student authentication required");
    const enrId = path.split("/")[3];
    const enr = state.enrollments.find(
      (e) => e.id === enrId && e.studentId === currentStudent.id,
    );
    if (!enr) throw new Error("Enrollment record not found.");
    if (body?.discountCode) {
      try {
        const res = validatePublicDiscountOrReferral(
          body.discountCode,
          enr.courseId,
          Number(enr.originalFee ?? 5000),
        );
        enr.discountCode = res.code;
        enr.discountAmount = res.discountAmount;
        enr.finalFee = res.finalFee;
      } catch {
        // ignore invalid optional code
      }
    }
    enr.paymentStatus = "VERIFIED";
    enr.status = "ACTIVE";
    enr.enrolledAt = new Date().toISOString();
    saveDemoState(state);
    return { enrollment: enr, message: "Fee payment verified! Course is now unlocked." } as T;
  }
  if (path.startsWith("/student/learning/")) {
    const courseId = path.split("/")[3];
    const enr = state.enrollments.find(
      (e) =>
        e.studentId === currentStudent?.id &&
        (e.courseId === courseId ||
          state.courses.find((c) => c.id === e.courseId)?.slug === courseId),
    );
    if (!enr) {
      throw new Error("Please enroll and complete fee payment to open this course.");
    }
    if (enr.paymentStatus === "PENDING") {
      throw new Error("Fee payment is pending. Complete your course fee payment to unlock lessons and videos.");
    }
    const course =
      state.courses.find((c) => c.id === enr.courseId) || state.courses[0];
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
        (course as any).assessment?.questions?.length
          ? {
              id: `quiz-${course.id}`,
              title: (course as any).assessment.title || `${course.title} — Final Assessment`,
              passingScore: Number((course as any).assessment.passingScore ?? 70),
              pdfUrl: (course as any).assessment.pdfUrl || "",
              questionsJson: (course as any).assessment.questions,
              attempts: quizAttempts,
            }
          : {
              id: `quiz-${course.id}`,
              title: `${course.title} — Readiness Assessment`,
              passingScore: 70,
              questionsJson: [
                {
                  id: "q1",
                  prompt: "Which approach best aligns with VLearnin's applied learning model?",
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
    const course = state.courses.find((c) => c.id === courseId);
    const answers = body?.answers || {};
    const customQuestions = (course as any)?.assessment?.questions;
    let correct = 0;
    let total = 1;
    let passingScore = Number((course as any)?.assessment?.passingScore ?? 70);

    if (Array.isArray(customQuestions) && customQuestions.length > 0) {
      total = customQuestions.length;
      customQuestions.forEach((q: any, idx: number) => {
        const chosen = answers[q.id || String(idx)];
        if (chosen === q.correctIndex) correct += 1;
      });
    } else {
      const selected = answers.q1 ?? answers["0"];
      correct = selected === 1 ? 1 : 0;
    }

    const score = Math.round((correct / total) * 100);
    const passed = score >= passingScore;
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
    return { score, passed, correct, total } as T;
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
