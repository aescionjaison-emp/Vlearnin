"use client";

import { OFFICIAL_CATEGORIES, OFFICIAL_COURSES } from "@vlearnin/shared";
import { loadPlatformStateFromFirestore, syncPlatformStateToFirestore } from "./firebase-sync";

const STORAGE_KEY = "vlearnin_demo_platform_v3";
const ADMIN_SESSION_KEY = "vlearnin_demo_admin_session";
const STUDENT_SESSION_KEY = "vlearnin_demo_student_session";

let firestoreSyncTimer: ReturnType<typeof setTimeout> | null = null;

export interface DemoState {
  adminUsers: Array<{
    id: string;
    email: string;
    name: string;
    password: string;
    role: string;
    permissions: string[];
    accountStatus: string;
    isActive: boolean;
    phone?: string;
    lastLoginAt?: string;
    createdAt: string;
  }>;
  students: Array<{
    id: string;
    studentCode: string;
    referenceId: string;
    vendorId?: string | null;
    referralCodeUsed?: string | null;
    fullName: string;
    displayName?: string;
    email: string;
    password: string;
    phone?: string;
    city?: string;
    qualification?: string;
    collegeName?: string;
    preferredMode: string;
    accountStatus: string;
    emailVerified: boolean;
    createdAt: string;
  }>;
  mentors: Array<{
    id: string;
    mentorCode: string;
    fullName: string;
    email: string;
    phone?: string;
    designation: string;
    specialization: string;
    bio?: string;
    status: string;
    assignments: Array<{ courseId: string; course: { id: string; title: string } }>;
  }>;
  courses: Array<any>;
  batches: Array<any>;
  enrollments: Array<any>;
  trainees: Array<any>;
  enquiries: Array<any>;
  discounts: Array<any>;
  vendors: Array<any>;
  vendorReferrals: Array<any>;
  certificates: Array<any>;
  certificateTemplates: Array<any>;
  notifications: Array<any>;
  auditLogs: Array<any>;
  siteContent: Array<any>;
  siteVersions: Array<any>;
  media: Array<any>;
  backups: Array<any>;
}

const ALL_PERMISSIONS = [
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
];

const CREATOR_PERMISSIONS = [
  "DASHBOARD_VIEW",
  "COURSES_READ",
  "COURSES_WRITE",
  "MENTORS_READ",
  "MENTORS_WRITE",
  "CONTENT_READ",
  "CONTENT_WRITE",
  "CONTENT_PUBLISH",
  "CERTIFICATES_READ",
  "CERTIFICATES_ISSUE",
];

function createInitialState(): DemoState {
  const now = new Date().toISOString();
  const courses = OFFICIAL_COURSES.map((c, idx) => {
    const cat = OFFICIAL_CATEGORIES.find((k) => k.slug === c.categorySlug);
    return {
      id: `course-${idx + 1}`,
      slug: c.slug,
      title: c.title,
      categoryId: c.categorySlug,
      category: { id: c.categorySlug, name: cat?.name || "Certification" },
      durationHours: c.durationHours,
      durationLabel: c.durationLabel,
      summary: c.summary,
      overview: c.overview,
      idealFor: c.idealFor,
      feeDisplay: "Contact Admissions",
      batchDetails: "Weekday & Weekend Batches",
      status: "PUBLISHED",
      modules: (c.modules || []).map((m, mIdx) => ({
        id: `mod-${idx + 1}-${mIdx + 1}`,
        moduleNumber: m.moduleNumber || mIdx + 1,
        title: m.title,
        summary: m.summary,
        durationHours: m.durationHours || 6,
        topics: m.topics || [],
      })),
    };
  });

  const mentors = [
    {
      id: "mentor-1",
      mentorCode: "VLN-MNT-101",
      fullName: "Ananya Rao",
      email: "ananya.rao@vlearnin.example",
      phone: "+91 98450 11223",
      designation: "Lead AI & Business Analytics Mentor",
      specialization: "Generative AI, Power BI, SQL & Applied Analytics",
      bio: "Former Senior Analytics Consultant with 9+ years of industry experience.",
      status: "ACTIVE",
      assignments: [
        { courseId: courses[0].id, course: { id: courses[0].id, title: courses[0].title } },
        { courseId: courses[1].id, course: { id: courses[1].id, title: courses[1].title } },
      ],
    },
    {
      id: "mentor-2",
      mentorCode: "VLN-MNT-102",
      fullName: "Karthik Menon",
      email: "karthik.menon@vlearnin.example",
      phone: "+91 98450 44556",
      designation: "Corporate Finance & Growth Mentor",
      specialization: "Financial Modelling, Valuation & Digital Performance",
      bio: "CFA charterholder and corporate finance trainer.",
      status: "ACTIVE",
      assignments: [
        { courseId: courses[2].id, course: { id: courses[2].id, title: courses[2].title } },
      ],
    },
  ];

  const batches = [
    {
      id: "batch-1",
      batchCode: "VLN-AI-2026-W1",
      name: "Weekend Morning Cohort — Rajajinagar & Hybrid",
      courseId: courses[0].id,
      course: { id: courses[0].id, title: courses[0].title, slug: courses[0].slug },
      mentorId: mentors[0].id,
      mentor: { id: mentors[0].id, fullName: mentors[0].fullName, designation: mentors[0].designation },
      learningMode: "Classroom & Hybrid (Rajajinagar)",
      schedule: "Sat & Sun · 10:00 AM – 1:00 PM IST",
      startDate: "2026-06-06T04:30:00Z",
      capacity: 25,
      status: "ACTIVE",
    },
    {
      id: "batch-2",
      batchCode: "VLN-PBI-2026-W1",
      name: "Weekday Evening Practical Batch",
      courseId: courses[1].id,
      course: { id: courses[1].id, title: courses[1].title, slug: courses[1].slug },
      mentorId: mentors[0].id,
      mentor: { id: mentors[0].id, fullName: mentors[0].fullName, designation: mentors[0].designation },
      learningMode: "Classroom & Hybrid (Rajajinagar)",
      schedule: "Mon, Wed, Fri · 6:00 PM – 8:00 PM IST",
      startDate: "2026-06-15T12:30:00Z",
      capacity: 30,
      status: "UPCOMING",
    },
  ];

  const students = [
    {
      id: "stu-1",
      studentCode: "VL-STU-2026-0001",
      referenceId: "VL-REF-0001",
      vendorId: "ven-1",
      referralCodeUsed: "VL-VENDOR01",
      fullName: "Aarav Sharma",
      displayName: "Aarav",
      email: "student@vlearnin.com",
      password: "Student@2026",
      phone: "+91 99001 12233",
      city: "Bengaluru",
      qualification: "B.Com",
      collegeName: "MES College of Arts, Commerce & Science, Bengaluru",
      preferredMode: "Classroom (Rajajinagar)",
      accountStatus: "ACTIVE",
      emailVerified: true,
      createdAt: now,
    },
    {
      id: "stu-2",
      studentCode: "VL-STU-2026-0002",
      referenceId: "VL-REF-0002",
      vendorId: null,
      referralCodeUsed: null,
      fullName: "Diya Nair",
      displayName: "Diya",
      email: "student2@vlearnin.com",
      password: "Student@2026",
      phone: "+91 99002 33445",
      city: "Bengaluru",
      qualification: "BBA",
      collegeName: "Mount Carmel College, Bengaluru",
      preferredMode: "Hybrid (Classroom + Live Online)",
      accountStatus: "ACTIVE",
      emailVerified: true,
      createdAt: now,
    },
  ];

  const enrollments = [
    {
      id: "enr-1",
      studentId: "stu-1",
      courseId: courses[0].id,
      batchId: batches[0].id,
      batchCode: batches[0].batchCode,
      learningMode: "Classroom (Rajajinagar)",
      originalFee: 5000,
      discountCode: "VLEARNIN20",
      discountAmount: 1000,
      finalFee: 4000,
      paymentStatus: "VERIFIED",
      vendorId: "ven-1",
      referralCode: "VL-VENDOR01",
      status: "COMPLETED",
      registeredAt: "2026-04-10T09:00:00Z",
      enrolledAt: "2026-04-10T09:00:00Z",
    },
    {
      id: "enr-2",
      studentId: "stu-1",
      courseId: courses[1].id,
      batchId: batches[1].id,
      batchCode: batches[1].batchCode,
      learningMode: "Classroom (Rajajinagar)",
      originalFee: 5000,
      discountCode: null,
      discountAmount: 0,
      finalFee: 5000,
      paymentStatus: "VERIFIED",
      vendorId: null,
      referralCode: null,
      status: "ACTIVE",
      registeredAt: "2026-05-15T09:00:00Z",
      enrolledAt: "2026-05-15T09:00:00Z",
    },
  ];

  const certificates = [
    {
      id: "cert-1",
      certificateId: "VLN-2026-841209",
      studentId: "stu-1",
      courseId: courses[0].id,
      recipientName: "Aarav Sharma",
      programmeTitle: courses[0].title,
      programmeDuration: "30 Hours (5 Modules × 6 Hours)",
      grade: "Distinction",
      completionDate: "2026-05-20T12:00:00Z",
      issueDate: "2026-05-21T10:00:00Z",
      issuingAuthority: "Ananya Rao · VLearnin Academy, Bengaluru",
      status: "ACTIVE",
    },
  ];

  return {
    adminUsers: [
      {
        id: "adm-1",
        email: "admin@vlearnin.com",
        name: "VLearnin Admin",
        password: "Admin@2026",
        role: "ADMIN",
        permissions: ALL_PERMISSIONS,
        accountStatus: "ACTIVE",
        isActive: true,
        phone: "+91 70223 37580",
        lastLoginAt: now,
        createdAt: now,
      },
    ],
    students,
    mentors,
    courses: courses.map((c) => ({ ...c, feeAmount: 5000, level: "Beginner" })),
    batches,
    enrollments,
    trainees: [
      {
        id: "trn-1",
        studentId: "stu-1",
        courseId: courses[0].id,
        batchId: batches[0].id,
        attendancePercent: 96,
        completionStatus: "COMPLETED",
        notes: "Completed capstone with distinction.",
      },
      {
        id: "trn-2",
        studentId: "stu-1",
        courseId: courses[1].id,
        batchId: batches[1].id,
        attendancePercent: 90,
        completionStatus: "IN_PROGRESS",
        notes: "Active batch participant.",
      },
      {
        id: "trn-3",
        studentId: "stu-2",
        courseId: courses[1].id,
        batchId: batches[1].id,
        attendancePercent: 92,
        completionStatus: "IN_PROGRESS",
        notes: "Active batch participant.",
      },
    ],
    enquiries: [
      {
        id: "enq-1",
        studentId: "stu-1",
        name: "Aarav Sharma",
        email: "student@vlearnin.com",
        phone: "+91 99001 12233",
        courseId: courses[1].id,
        courseTitle: courses[1].title,
        subject: "Power BI Batch Timing Inquiry",
        message: "Are weekend batches available at the Rajajinagar campus?",
        status: "CONTACTED",
        adminResponse: "Yes, Saturday & Sunday 10 AM - 1 PM cohorts are open.",
        internalNote: "Student prefers weekend schedule.",
        followUpDate: "2026-12-12",
        createdAt: now,
      },
    ],
    discounts: [
      {
        id: "disc-1",
        code: "VLEARNIN20",
        title: "Early Bird 20% Certification Offer",
        type: "PERCENTAGE",
        value: 20,
        courseIds: [],
        studentId: null,
        startDate: "2026-01-01",
        expiryDate: "2027-12-31",
        maxUses: 500,
        usedCount: 1,
        isActive: true,
        showBanner: true,
        bannerText: "Special Offer: Use code VLEARNIN20 for 20% off your course enrollment!",
        createdAt: now,
      },
    ],
    vendors: [
      {
        id: "ven-1",
        vendorCode: "VL-VEN-0001",
        name: "Campus Career Partner",
        email: "partner@vlearnin.com",
        phone: "+91 98450 99887",
        referralCode: "VL-VENDOR01",
        discountPercent: 15,
        commissionPercent: 10,
        status: "ACTIVE",
        createdAt: now,
      },
    ],
    vendorReferrals: [
      {
        id: "vref-1",
        vendorId: "ven-1",
        studentId: "stu-1",
        studentReferenceId: "VL-REF-0001",
        courseId: courses[0].id,
        enrollmentId: "enr-1",
        discountAmount: 1000,
        commissionAmount: 400,
        status: "CONVERTED",
        referredAt: now,
      },
    ],
    certificates,
    certificateTemplates: [
      {
        id: "tpl-1",
        name: "VLearnin Classic Navy & Gold",
        description: "Official VLearnin 30-hour certification credential layout.",
        isDefault: true,
        layoutJson: {
          primaryColor: "#10264A",
          accentColor: "#C49A59",
          titleText: "CERTIFICATE OF PRACTICAL COMPLETION",
          subtitleText: "THE V-WAY TO LEARN, BUILD & LEAD",
          signatoryName: "VLearnin Academic Board",
          signatoryTitle: "Director of Academic Programs, Bengaluru",
        },
      },
    ],
    notifications: [
      {
        id: "notif-1",
        recipientType: "ADMIN",
        title: "VLearnin Demo Platform Ready",
        message: "Admin, Creator, and Student demo accounts are active.",
        category: "INFO",
        isRead: false,
        createdAt: now,
      },
      {
        id: "notif-2",
        recipientType: "STUDENT",
        recipientId: "stu-1",
        title: "Certificate Issued: VLN-2026-841209",
        message: `Your verified certificate for ${courses[0].title} is ready.`,
        category: "SUCCESS",
        isRead: false,
        createdAt: now,
      },
    ],
    auditLogs: [
      {
        id: "log-1",
        actorEmail: "admin@vlearnin.com",
        action: "DEMO_PLATFORM_INITIALIZED",
        entityType: "System",
        result: "SUCCESS",
        createdAt: now,
      },
    ],
    siteContent: [
      {
        key: "home_hero",
        section: "home_hero",
        content: {
          headline: "The V-Way to Learn, Build & Lead.",
          subtext:
            "Practical 30-hour certification programmes in AI, Power BI, Financial Modelling & Digital Media in Bengaluru.",
          ctaLabel: "Explore Programmes",
          accentColor: "#2463A6",
        },
      },
    ],
    siteVersions: [],
    media: [
      {
        id: "media-1",
        fileName: "hero-1.jpg",
        publicUrl: "/images/hero-1.jpg",
        altText: "VLearnin Bengaluru Classroom",
      },
    ],
    backups: [],
  };
}

export function getDemoState(): DemoState {
  if (typeof window === "undefined") return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const init = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
      return init;
    }
    return JSON.parse(raw) as DemoState;
  } catch {
    return createInitialState();
  }
}

export function saveDemoState(state: DemoState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
  if (firestoreSyncTimer) clearTimeout(firestoreSyncTimer);
  firestoreSyncTimer = setTimeout(() => {
    syncPlatformStateToFirestore({
      courses: state.courses,
      discounts: state.discounts,
      vendors: state.vendors,
      enquiries: state.enquiries,
      batches: state.batches,
      trainees: state.trainees,
    }).catch(() => {});
  }, 600);
}

export async function hydrateDemoStateFromFirestore(): Promise<void> {
  if (typeof window === "undefined") return;
  const remote = await loadPlatformStateFromFirestore();
  if (!remote) return;
  const current = getDemoState();
  const merged = {
    ...current,
    ...(Array.isArray(remote.courses) && remote.courses.length > 0 ? { courses: remote.courses } : {}),
    ...(Array.isArray(remote.discounts) ? { discounts: remote.discounts } : {}),
    ...(Array.isArray(remote.vendors) ? { vendors: remote.vendors } : {}),
    ...(Array.isArray(remote.enquiries) ? { enquiries: remote.enquiries } : {}),
    ...(Array.isArray(remote.batches) ? { batches: remote.batches } : {}),
    ...(Array.isArray(remote.trainees) ? { trainees: remote.trainees } : {}),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // ignore
  }
}

export function shouldUseDemoMode(): boolean {
  if (typeof window === "undefined") return false;
  if (process.env.NEXT_PUBLIC_API_URL) return false;
  return (
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
  );
}

export function demoAdminLogin(email: string, password: string) {
  const state = getDemoState();
  const norm = email.trim().toLowerCase();
  const user = state.adminUsers.find(
    (u) => u.email.toLowerCase() === norm && u.password === password,
  );
  if (!user) {
    throw new Error("Invalid Admin email or password.");
  }
  if (!user.isActive || user.accountStatus !== "ACTIVE") {
    throw new Error("Administrator account is suspended.");
  }
  const sessionUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    permissions: user.permissions,
    phone: user.phone,
  };
  window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(sessionUser));
  state.auditLogs.unshift({
    id: `log-${Date.now()}`,
    actorEmail: user.email,
    action: "ADMIN_DEMO_LOGIN",
    entityType: "AdminUser",
    result: "SUCCESS",
    createdAt: new Date().toISOString(),
  });
  saveDemoState(state);
  return { user: sessionUser, csrfToken: "demo-csrf" };
}

export function getDemoAdminSession() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function demoAdminLogout() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
  }
}

export function demoStudentLogin(email: string, password: string) {
  const state = getDemoState();
  const norm = email.trim().toLowerCase();
  const student = state.students.find(
    (s) => s.email.toLowerCase() === norm && s.password === password,
  );
  if (!student) {
    throw new Error("Invalid student email or password.");
  }
  if (student.accountStatus !== "ACTIVE") {
    throw new Error("Student account is suspended.");
  }
  const { password: _p, ...safe } = student;
  const profile = { ...safe, role: "STUDENT" as const };
  window.localStorage.setItem(STUDENT_SESSION_KEY, JSON.stringify(profile));
  return { student: profile, csrfToken: "demo-student-csrf" };
}

export function demoStudentRegister(input: {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  college?: string;
  degree?: string;
  referralCode?: string;
}) {
  const state = getDemoState();
  const norm = input.email.trim().toLowerCase();
  if (state.students.some((s) => s.email.toLowerCase() === norm)) {
    throw new Error("An account with this email already exists.");
  }
  const nextSeq = String(state.students.length + 1).padStart(4, "0");
  const refCode = input.referralCode?.trim().toUpperCase() || null;
  const matchedVendor = refCode
    ? (state.vendors || []).find((v) => v.referralCode?.toUpperCase() === refCode && v.status === "ACTIVE")
    : null;
  const matchedStudent = refCode && !matchedVendor
    ? (state.students || []).find(
        (s) =>
          s.referenceId?.toUpperCase() === refCode ||
          s.studentCode?.toUpperCase() === refCode,
      )
    : null;
  if (refCode && !matchedVendor && !matchedStudent) {
    throw new Error(
      "Invalid referral code. Enter a valid Student Reference ID (e.g. VL-REF-0001) or Partner Referral Code, or leave it blank.",
    );
  }
  const referenceId = `VL-REF-${nextSeq}`;
  const created = {
    id: `stu-${Date.now()}`,
    studentCode: `VL-STU-2026-${nextSeq}`,
    referenceId,
    vendorId: matchedVendor?.id || null,
    referredByStudentId: matchedStudent?.id || null,
    referralCodeUsed: matchedVendor
      ? matchedVendor.referralCode
      : matchedStudent
        ? matchedStudent.referenceId
        : null,
    fullName: input.fullName.trim(),
    displayName: input.fullName.trim().split(" ")[0],
    email: norm,
    password: input.password,
    phone: input.phone || "",
    city: "Bengaluru",
    qualification: input.degree || "B.Com",
    collegeName: input.college || "VLearnin Academy Learner",
    preferredMode: "Classroom (Rajajinagar)",
    accountStatus: "ACTIVE",
    emailVerified: true,
    createdAt: new Date().toISOString(),
  };
  state.students.unshift(created);
  if (matchedVendor) {
    state.vendorReferrals = state.vendorReferrals || [];
    state.vendorReferrals.unshift({
      id: `vref-${Date.now()}`,
      vendorId: matchedVendor.id,
      studentId: created.id,
      studentReferenceId: referenceId,
      courseId: null,
      enrollmentId: null,
      discountAmount: 0,
      commissionAmount: 0,
      status: "PENDING",
      referredAt: new Date().toISOString(),
    });
  }
  saveDemoState(state);
  const { password: _p, ...safe } = created;
  const profile = { ...safe, role: "STUDENT" as const };
  window.localStorage.setItem(STUDENT_SESSION_KEY, JSON.stringify(profile));
  return { student: profile, csrfToken: "demo-student-csrf" };
}

export function getDemoStudentSession() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STUDENT_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function demoStudentLogout() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STUDENT_SESSION_KEY);
  }
}

const DEMO_CATEGORY_NAMES: Record<string, string> = {
  "ai-business-intelligence": "AI & Business Intelligence",
  "corporate-finance-capital-markets": "Corporate Finance & Capital Markets",
  "digital-marketing-creative-media": "Digital Marketing & Creative Media",
};

export function validatePublicDiscountOrReferral(
  rawCode: string,
  courseId: string,
  baseFee: number,
): {
  valid: boolean;
  source: "DISCOUNT" | "VENDOR_REFERRAL";
  code: string;
  title: string;
  discountAmount: number;
  finalFee: number;
  vendorId?: string;
} {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) throw new Error("Enter a discount or referral code.");
  const state = getDemoState();

  const disc = (state.discounts || []).find((d) => d.code?.toUpperCase() === code);
  if (disc) {
    if (!disc.isActive) throw new Error("This offer is inactive.");
    const now = Date.now();
    if (disc.startDate && new Date(disc.startDate).getTime() > now) {
      throw new Error("This offer has not started yet.");
    }
    if (disc.expiryDate && new Date(disc.expiryDate).getTime() < now) {
      throw new Error("This coupon code has expired.");
    }
    if (disc.maxUses && Number(disc.usedCount || 0) >= Number(disc.maxUses)) {
      throw new Error("This coupon has reached its maximum usage limit.");
    }
    if (Array.isArray(disc.courseIds) && disc.courseIds.length > 0 && !disc.courseIds.includes(courseId)) {
      throw new Error("This coupon is not valid for the selected course.");
    }
    const discountAmount =
      disc.type === "FIXED"
        ? Math.min(baseFee, Number(disc.value || 0))
        : Math.round((baseFee * Number(disc.value || 0)) / 100);
    return {
      valid: true,
      source: "DISCOUNT",
      code: disc.code,
      title: disc.title,
      discountAmount,
      finalFee: Math.max(0, baseFee - discountAmount),
    };
  }

  const vendor = (state.vendors || []).find(
    (v) => v.referralCode?.toUpperCase() === code && v.status === "ACTIVE",
  );
  if (vendor) {
    const discountAmount = Math.round((baseFee * Number(vendor.discountPercent || 0)) / 100);
    return {
      valid: true,
      source: "VENDOR_REFERRAL",
      code: vendor.referralCode,
      title: `${vendor.name} Referral (${vendor.discountPercent}% Off)`,
      discountAmount,
      finalFee: Math.max(0, baseFee - discountAmount),
      vendorId: vendor.id,
    };
  }

  throw new Error("Invalid or expired discount / referral code.");
}

export function mergePublishedDemoCourses<T extends Record<string, any>>(
  baseCourses: T[],
): T[] {
  if (!shouldUseDemoMode()) return baseCourses;
  const state = getDemoState();
  const published = (state.courses || []).filter(
    (c) => c.status === "PUBLISHED" || c.approvalStatus === "PUBLISHED",
  );
  if (published.length === 0) return baseCourses;

  const bySlug = new Map<string, any>(published.map((c) => [c.slug, c]));
  const mergedBase = baseCourses.map((oc) => {
    const pc = bySlug.get(oc.slug);
    if (!pc) return oc;
    return {
      ...oc,
      title: pc.title || oc.title,
      summary: pc.summary || oc.summary,
      overview: pc.overview || oc.overview,
      idealFor: pc.idealFor || oc.idealFor,
      durationHours: pc.durationHours || oc.durationHours,
      durationLabel:
        pc.durationLabel || `${pc.durationHours || oc.durationHours || 30} Hours`,
      image: pc.imageUrl || oc.image,
      categorySlug: pc.categoryId || oc.categorySlug,
      categoryName:
        DEMO_CATEGORY_NAMES[pc.categoryId] || oc.categoryName,
      modules: Array.isArray(pc.modules) && pc.modules.length > 0 ? pc.modules : oc.modules,
    };
  });

  const extra = published
    .filter((pc) => !baseCourses.some((oc) => oc.slug === pc.slug))
    .map((pc) => ({
      ...(baseCourses[0] || {}),
      slug: pc.slug,
      title: pc.title,
      categorySlug: pc.categoryId || "ai-business-intelligence",
      categoryName:
        DEMO_CATEGORY_NAMES[pc.categoryId] || "AI & Business Intelligence",
      durationHours: pc.durationHours || 30,
      durationLabel: pc.durationLabel || `${pc.durationHours || 30} Hours`,
      summary: pc.summary || "Industry-aligned 30-hour certification programme.",
      overview: pc.overview || pc.summary || "",
      idealFor: pc.idealFor || "Undergraduate & Postgraduate Students",
      image: pc.imageUrl || "/images/course-ai-commerce.jpg",
      tools: pc.tools || ["AI Tools", "Practical Capstone"],
      modules: pc.modules || [],
      __isDemoCustom: true,
    })) as unknown as T[];

  return [...extra, ...mergedBase];
}
