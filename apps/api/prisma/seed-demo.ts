import { PrismaClient } from "@prisma/client";
import { randomBytes } from "crypto";
import * as argon2 from "argon2";
import {
  OFFICIAL_CATEGORIES,
  OFFICIAL_COMBOS,
  OFFICIAL_COURSES,
} from "@vlearnin/shared";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run demo seed in NODE_ENV=production.");
  }

  console.log("Seeding VLearnin isolated demo database...");

  // 1. Categories
  const categoryMap = new Map<string, string>();
  for (let i = 0; i < OFFICIAL_CATEGORIES.length; i++) {
    const cat = OFFICIAL_CATEGORIES[i];
    const upserted = await prisma.courseCategory.upsert({
      where: { slug: cat.slug },
      create: {
        slug: cat.slug,
        name: cat.name,
        shortName: cat.shortName,
        description: cat.description,
        outcomeSummary: cat.outcomeSummary,
        imageUrl: null,
        displayOrder: i + 1,
      },
      update: {
        name: cat.name,
        shortName: cat.shortName,
        description: cat.description,
        outcomeSummary: cat.outcomeSummary,
        displayOrder: i + 1,
      },
    });
    categoryMap.set(cat.slug, upserted.id);
  }

  // 2. Mentors
  const mentor1 = await prisma.mentor.upsert({
    where: { email: "ananya.rao@vlearnin.example" },
    create: {
      mentorCode: "VLN-MNT-101",
      fullName: "Ananya Rao",
      email: "ananya.rao@vlearnin.example",
      phone: "+91 98450 11223",
      designation: "Lead AI & Business Analytics Mentor",
      specialization: "Generative AI, Power BI, SQL & Applied Analytics",
      bio: "Former Senior Analytics Consultant with 9+ years of industry experience mentoring commerce and technology graduates.",
      status: "ACTIVE",
    },
    update: {},
  });

  const mentor2 = await prisma.mentor.upsert({
    where: { email: "karthik.menon@vlearnin.example" },
    create: {
      mentorCode: "VLN-MNT-102",
      fullName: "Karthik Menon",
      email: "karthik.menon@vlearnin.example",
      phone: "+91 98450 44556",
      designation: "Corporate Finance & Growth Mentor",
      specialization: "Financial Modelling, Valuation & Digital Performance",
      bio: "CFA charterholder and corporate finance trainer guiding B.Com, BBA, and MBA learners into analyst roles.",
      status: "ACTIVE",
    },
    update: {},
  });

  // 3. Official Courses + Modules + Tools + Mentor Links
  const courseIds: Record<string, string> = {};
  const fallbackCategoryId = Array.from(categoryMap.values())[0];

  for (let i = 0; i < OFFICIAL_COURSES.length; i++) {
    const c = OFFICIAL_COURSES[i];
    const catId = categoryMap.get(c.categorySlug) || fallbackCategoryId;
    const course = await prisma.course.upsert({
      where: { slug: c.slug },
      create: {
        slug: c.slug,
        title: c.title,
        categoryId: catId,
        durationHours: c.durationHours,
        durationLabel: c.durationLabel,
        summary: c.summary,
        overview: c.overview,
        idealFor: c.idealFor,
        capstoneTitle: c.capstoneTitle,
        capstoneDescription: c.capstoneDescription,
        careerPathways: c.careerPathways,
        learningModes: c.learningModes,
        feeDisplay: "Contact Admissions",
        batchDetails: "Weekday & Weekend Batches (Rajajinagar & Hybrid)",
        imageUrl: null,
        status: "PUBLISHED",
        displayOrder: i + 1,
      },
      update: {
        title: c.title,
        categoryId: catId,
        durationHours: c.durationHours,
        durationLabel: c.durationLabel,
        summary: c.summary,
        overview: c.overview,
        idealFor: c.idealFor,
        capstoneTitle: c.capstoneTitle,
        capstoneDescription: c.capstoneDescription,
        status: "PUBLISHED",
      },
    });
    courseIds[c.slug] = course.id;

    const moduleCount = await prisma.courseModule.count({ where: { courseId: course.id } });
    if (moduleCount === 0 && Array.isArray(c.modules)) {
      for (let m = 0; m < c.modules.length; m++) {
        const mod = c.modules[m];
        await prisma.courseModule.create({
          data: {
            courseId: course.id,
            moduleNumber: mod.moduleNumber || m + 1,
            title: mod.title,
            summary: mod.summary || "",
            durationHours: mod.durationHours || 6,
            topics: mod.topics || [],
          },
        });
      }
    }

    const assignedMentor = i % 2 === 0 ? mentor1 : mentor2;
    await prisma.mentorAssignment.upsert({
      where: {
        mentorId_courseId: { mentorId: assignedMentor.id, courseId: course.id },
      },
      create: {
        mentorId: assignedMentor.id,
        courseId: course.id,
      },
      update: {},
    });
  }

  // 4. Career Combos
  for (let i = 0; i < OFFICIAL_COMBOS.length; i++) {
    const combo = OFFICIAL_COMBOS[i];
    await prisma.careerCombo.upsert({
      where: { slug: combo.slug },
      create: {
        slug: combo.slug,
        title: combo.title,
        durationHours: combo.durationHours,
        durationLabel: combo.durationLabel,
        includedLabel: combo.includedLabel,
        idealFor: combo.idealFor,
        summary: combo.summary,
        outcomes: combo.outcomes,
        imageUrl: null,
        feeDisplay: null,
        displayOrder: i + 1,
        status: "PUBLISHED",
      },
      update: {
        title: combo.title,
        durationHours: combo.durationHours,
        durationLabel: combo.durationLabel,
        includedLabel: combo.includedLabel,
        idealFor: combo.idealFor,
        summary: combo.summary,
        outcomes: combo.outcomes,
      },
    });
  }

  // 5. Demo Batches
  const aiCourseId = courseIds["generative-ai-prompt-engineering"] || Object.values(courseIds)[0];
  const pbiCourseId = courseIds["power-bi-business-intelligence"] || Object.values(courseIds)[1];
  const fmCourseId = courseIds["financial-modelling-valuation"] || Object.values(courseIds)[2];

  const aiBatch = await prisma.courseBatch.upsert({
    where: { batchCode: "VLN-AI-2026-W1" },
    create: {
      courseId: aiCourseId,
      batchCode: "VLN-AI-2026-W1",
      name: "Weekend Morning Cohort — Rajajinagar & Hybrid",
      learningMode: "Classroom & Hybrid (Rajajinagar)",
      schedule: "Sat & Sun · 10:00 AM – 1:00 PM IST",
      startDate: new Date("2026-06-06T04:30:00Z"),
      expectedEndDate: new Date("2026-07-12T07:30:00Z"),
      capacity: 25,
      status: "ACTIVE",
      mentorId: mentor1.id,
    },
    update: {},
  });

  const pbiBatch = await prisma.courseBatch.upsert({
    where: { batchCode: "VLN-PBI-2026-W1" },
    create: {
      courseId: pbiCourseId,
      batchCode: "VLN-PBI-2026-W1",
      name: "Weekday Evening Practical Batch",
      learningMode: "Classroom & Hybrid (Rajajinagar)",
      schedule: "Mon, Wed, Fri · 6:00 PM – 8:00 PM IST",
      startDate: new Date("2026-06-15T12:30:00Z"),
      expectedEndDate: new Date("2026-07-24T14:30:00Z"),
      capacity: 30,
      status: "UPCOMING",
      mentorId: mentor1.id,
    },
    update: {},
  });

  if (fmCourseId) {
    await prisma.courseBatch.upsert({
      where: { batchCode: "VLN-FM-2026-W1" },
      create: {
        courseId: fmCourseId,
        batchCode: "VLN-FM-2026-W1",
        name: "B.Com & MBA Finance Cohort",
        learningMode: "Classroom (Rajajinagar)",
        schedule: "Sat & Sun · 2:00 PM – 5:00 PM IST",
        startDate: new Date("2026-07-04T08:30:00Z"),
        expectedEndDate: new Date("2026-08-09T11:30:00Z"),
        capacity: 24,
        status: "UPCOMING",
        mentorId: mentor2.id,
      },
      update: {},
    });
  }

  // 6. Demo Admin Users (OTP login)
  await prisma.adminUser.upsert({
    where: { email: "admin.demo@vlearnin.example" },
    create: {
      email: "admin.demo@vlearnin.example",
      name: "VLearnin Demo Super Admin",
      role: "SUPER_ADMIN",
      accountStatus: "ACTIVE",
      isActive: true,
    },
    update: { role: "SUPER_ADMIN", accountStatus: "ACTIVE", isActive: true },
  });

  await prisma.adminUser.upsert({
    where: { email: "manager.demo@vlearnin.example" },
    create: {
      email: "manager.demo@vlearnin.example",
      name: "VLearnin Demo Course Manager",
      role: "COURSE_MANAGER",
      accountStatus: "ACTIVE",
      isActive: true,
    },
    update: { role: "COURSE_MANAGER", accountStatus: "ACTIVE", isActive: true },
  });

  // 7. Demo Students
  const demoStudentHash = await argon2.hash("VLearnin-Demo!2026", {
    type: argon2.argon2id,
  });
  const demoStudent2Hash = await argon2.hash("VLearnin-Test!2026", {
    type: argon2.argon2id,
  });

  const student1 = await prisma.student.upsert({
    where: { email: "student.demo@vlearnin.example" },
    create: {
      studentCode: "VLN-STU-100001",
      fullName: "Aarav Sharma",
      email: "student.demo@vlearnin.example",
      passwordHash: demoStudentHash,
      phone: "+91 99001 12233",
      collegeName: "MES College of Arts, Commerce & Science, Bengaluru",
      qualification: "B.Com",
      city: "Bengaluru",
      accountStatus: "ACTIVE",
      emailVerified: true,
    },
    update: {
      passwordHash: demoStudentHash,
      accountStatus: "ACTIVE",
      emailVerified: true,
    },
  });

  const student2 = await prisma.student.upsert({
    where: { email: "student2.demo@vlearnin.example" },
    create: {
      studentCode: "VLN-STU-100002",
      fullName: "Diya Nair",
      email: "student2.demo@vlearnin.example",
      passwordHash: demoStudent2Hash,
      phone: "+91 99002 33445",
      collegeName: "Mount Carmel College, Bengaluru",
      qualification: "BBA",
      city: "Bengaluru",
      accountStatus: "ACTIVE",
      emailVerified: true,
    },
    update: {
      passwordHash: demoStudent2Hash,
      accountStatus: "ACTIVE",
      emailVerified: true,
    },
  });

  // 8. Enrollments
  const existingEnr1 = await prisma.enrollment.findFirst({
    where: { studentId: student1.id, courseId: aiCourseId },
  });
  if (!existingEnr1) {
    await prisma.enrollment.create({
      data: {
        studentId: student1.id,
        courseId: aiCourseId,
        batchId: aiBatch.id,
        batchCode: aiBatch.batchCode,
        status: "COMPLETED",
        completedAt: new Date("2026-05-20T12:00:00Z"),
      },
    });
  }

  const existingEnr2 = await prisma.enrollment.findFirst({
    where: { studentId: student1.id, courseId: pbiCourseId },
  });
  if (!existingEnr2) {
    await prisma.enrollment.create({
      data: {
        studentId: student1.id,
        courseId: pbiCourseId,
        batchId: pbiBatch.id,
        batchCode: pbiBatch.batchCode,
        status: "ACTIVE",
      },
    });
  }

  const existingEnr3 = await prisma.enrollment.findFirst({
    where: { studentId: student2.id, courseId: pbiCourseId },
  });
  if (!existingEnr3) {
    await prisma.enrollment.create({
      data: {
        studentId: student2.id,
        courseId: pbiCourseId,
        batchId: pbiBatch.id,
        batchCode: pbiBatch.batchCode,
        status: "ACTIVE",
      },
    });
  }

  // 9. Certificate Template & Issued Demo Certificate
  const templateCount = await prisma.certificateTemplate.count();
  let defaultTemplateId: string | undefined;
  if (templateCount === 0) {
    const tpl = await prisma.certificateTemplate.create({
      data: {
        name: "VLearnin Classic Navy & Gold",
        description: "Official VLearnin 30-hour certification credential layout with QR verification.",
        isDefault: true,
        layoutJson: {
          primaryColor: "#10264A",
          accentColor: "#C49A59",
          borderStyle: "double",
          titleText: "CERTIFICATE OF PRACTICAL COMPLETION",
          subtitleText: "THE V-WAY TO LEARN, BUILD & LEAD",
          signatoryName: "VLearnin Academic Board",
          signatoryTitle: "Director of Academic Programs, Bengaluru",
          showQr: true,
          showDuration: true,
        },
      },
    });
    defaultTemplateId = tpl.id;
  }

  await prisma.certificate.upsert({
    where: { certificateId: "VLN-2026-841209" },
    create: {
      certificateId: "VLN-2026-841209",
      verificationToken: randomBytes(16).toString("hex"),
      studentId: student1.id,
      courseId: aiCourseId,
      templateId: defaultTemplateId || null,
      recipientName: student1.fullName,
      programmeTitle: "Generative AI & Prompt Engineering",
      programmeDuration: "30 Hours (5 Modules × 6 Hours)",
      completionDate: new Date("2026-05-20T12:00:00Z"),
      issueDate: new Date("2026-05-21T10:00:00Z"),
      issuingAuthority: "Ananya Rao · VLearnin Academy, Bengaluru",
      grade: "Distinction",
      status: "ACTIVE",
    },
    update: {},
  });

  // 10. Notifications
  const notifCount = await prisma.notification.count();
  if (notifCount === 0) {
    await prisma.notification.createMany({
      data: [
        {
          recipientType: "STUDENT",
          recipientId: student1.id,
          title: "Certificate Issued: Generative AI & Prompt Engineering",
          message: "Your verified certificate VLN-2026-841209 is ready for download.",
          category: "SUCCESS",
          link: "/student/certificates",
        },
        {
          recipientType: "ADMIN",
          title: "Demo Environment Initialized",
          message: "VLearnin demo courses, batches, students, and certificates are seeded.",
          category: "INFO",
          link: "/admin/dashboard",
        },
      ],
    });
  }

  // 11. Demo Creators & Password Admin/Creator Accounts
  const creatorHash = await argon2.hash("VLearnin-Creator!2026", {
    type: argon2.argon2id,
  });
  const creatorSimpleHash = await argon2.hash("Creator@2026", {
    type: argon2.argon2id,
  });
  const adminSimpleHash = await argon2.hash("Admin@2026", {
    type: argon2.argon2id,
  });

  await prisma.adminUser.upsert({
    where: { email: "admin@vlearnin.com" },
    create: {
      email: "admin@vlearnin.com",
      name: "VLearnin Super Admin",
      passwordHash: adminSimpleHash,
      role: "SUPER_ADMIN",
      accountStatus: "ACTIVE",
      isActive: true,
    },
    update: { passwordHash: adminSimpleHash, role: "SUPER_ADMIN", isActive: true },
  });

  const demoCreator = await prisma.creator.upsert({
    where: { email: "creator.demo@vlearnin.example" },
    create: {
      creatorCode: "VLN-CRT-1001",
      fullName: "Ananya Rao",
      email: "creator.demo@vlearnin.example",
      passwordHash: creatorHash,
      designation: "Lead AI & Analytics Instructor",
      qualification: "M.Tech, IIM Analytics Fellow",
      experienceYears: "9 Years",
      expertise: "Generative AI, Power BI & Business Analytics",
      bio: "Designing applied 30-hour certification programmes for Indian graduates.",
      photoUrl: "/images/domain-analytics.jpg",
      accountStatus: "ACTIVE",
      approvalStatus: "ACTIVE",
    },
    update: { passwordHash: creatorHash, accountStatus: "ACTIVE", approvalStatus: "ACTIVE" },
  });

  await prisma.creator.upsert({
    where: { email: "creator@vlearnin.com" },
    create: {
      creatorCode: "VLN-CRT-1002",
      fullName: "VLearnin Content Creator",
      email: "creator@vlearnin.com",
      passwordHash: creatorSimpleHash,
      designation: "Senior Curriculum Designer",
      expertise: "Corporate Finance & Digital Growth",
      photoUrl: "/images/hero-3.jpg",
      accountStatus: "ACTIVE",
      approvalStatus: "ACTIVE",
    },
    update: { passwordHash: creatorSimpleHash, accountStatus: "ACTIVE", approvalStatus: "ACTIVE" },
  });

  // 12. Seed Course Lessons, Assignment & Quiz on AI & Power BI Courses
  const firstCourseModules = await prisma.courseModule.findMany({
    where: { courseId: { in: [aiCourseId, pbiCourseId] } },
    orderBy: { moduleNumber: "asc" },
  });
  for (const mod of firstCourseModules) {
    const existingLessons = await prisma.courseLesson.count({ where: { moduleId: mod.id } });
    if (existingLessons === 0) {
      await prisma.courseLesson.createMany({
        data: [
          {
            moduleId: mod.id,
            lessonNumber: 1,
            title: `${mod.title} — Concept Walkthrough`,
            lessonType: "VIDEO",
            description: mod.summary || "Practical guided walkthrough with real industry workflows.",
            durationSeconds: 720,
            videoThumbnailUrl: "/images/course-ai-commerce.jpg",
            isFreePreview: mod.moduleNumber === 1,
          },
          {
            moduleId: mod.id,
            lessonNumber: 2,
            title: `${mod.title} — Applied Lab Exercise`,
            lessonType: "TEXT",
            description: "Step-by-step hands-on worksheet and practical checklist.",
            contentBody: `Complete the practical exercise for ${mod.title} using the structured prompt/analysis template discussed in class.`,
            durationSeconds: 480,
          },
        ],
      });
    }
  }

  const assignCount = await prisma.assignment.count({ where: { courseId: pbiCourseId } });
  if (assignCount === 0) {
    await prisma.assignment.create({
      data: {
        courseId: pbiCourseId,
        title: "Executive Sales & Margin Dashboard",
        instructions: "Build an interactive 3-page Power BI dashboard with KPI cards, regional drill-down, and DAX YoY margin calculation.",
      },
    });
  }

  const quizCount = await prisma.quiz.count({ where: { courseId: pbiCourseId } });
  if (quizCount === 0) {
    await prisma.quiz.create({
      data: {
        courseId: pbiCourseId,
        title: "Power BI & DAX Readiness Assessment",
        description: "Verify your understanding of data modeling, Power Query, and DAX measures.",
        passingScore: 70,
        questionsJson: [
          {
            id: "q1",
            prompt: "Which language is used for calculated measures in Power BI?",
            options: ["SQL", "DAX", "HTML", "CSS"],
            correctIndex: 1,
          },
          {
            id: "q2",
            prompt: "Which schema is recommended for Power BI analytical models?",
            options: ["Star Schema", "Flat CSV only", "Unlinked Tables", "Circular Graph"],
            correctIndex: 0,
          },
        ],
      },
    });
  }

  await prisma.course.updateMany({
    where: { id: pbiCourseId, creatorId: null },
    data: { creatorId: demoCreator.id },
  });

  console.log("Demo seed completed successfully.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
