import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";
import { StudentAuthGuard } from "./student.guard";

type StudentReq = Request & { studentUser: { id: string; email: string; fullName: string } };

@Controller("student")
@UseGuards(StudentAuthGuard)
export class StudentLearningController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("learning/:courseId")
  async getLearningCourse(
    @Req() req: StudentReq,
    @Param("courseId") courseId: string,
  ) {
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        studentId: req.studentUser.id,
        status: { in: ["REGISTERED", "UPCOMING", "ACTIVE", "COMPLETED"] },
        OR: [{ courseId }, { course: { slug: courseId } }],
      },
      include: {
        course: {
          include: {
            category: true,
            modules: {
              orderBy: { moduleNumber: "asc" },
              include: { lessons: { orderBy: { lessonNumber: "asc" } } },
            },
            assignments: true,
            quizzes: true,
            mentorAssignments: { include: { mentor: true } },
          },
        },
        batch: { include: { mentor: true } },
      },
    });

    if (!enrollment) {
      throw new ForbiddenException("You are not enrolled in this course");
    }

    const [progress, assignmentSubs, quizAttempts, certificate] = await Promise.all([
      this.prisma.lessonProgress.findMany({
        where: { studentId: req.studentUser.id, courseId: enrollment.courseId },
      }),
      this.prisma.assignmentSubmission.findMany({
        where: { studentId: req.studentUser.id },
      }),
      this.prisma.quizAttempt.findMany({
        where: { studentId: req.studentUser.id },
        orderBy: { attemptedAt: "desc" },
      }),
      this.prisma.certificate.findFirst({
        where: { studentId: req.studentUser.id, courseId: enrollment.courseId },
      }),
    ]);

    const allLessons = enrollment.course.modules.flatMap((m) => m.lessons);
    const completedIds = new Set(progress.filter((p) => p.completed).map((p) => p.lessonId));
    const completionPercent =
      allLessons.length > 0
        ? Math.round((completedIds.size / allLessons.length) * 100)
        : 0;

    // Strip answer keys from quiz questions
    const safeQuizzes = enrollment.course.quizzes.map((q) => {
      const questions = Array.isArray(q.questionsJson)
        ? (q.questionsJson as any[]).map(({ correctIndex: _c, ...rest }) => rest)
        : [];
      return {
        ...q,
        questionsJson: questions,
        attempts: quizAttempts.filter((a) => a.quizId === q.id),
      };
    });

    const assignmentsWithSubs = enrollment.course.assignments.map((a) => ({
      ...a,
      submission: assignmentSubs.find((s) => s.assignmentId === a.id) || null,
    }));

    return {
      enrollment,
      completionPercent,
      completedLessonCount: completedIds.size,
      totalLessonCount: allLessons.length,
      progress,
      assignments: assignmentsWithSubs,
      quizzes: safeQuizzes,
      certificate,
    };
  }

  @Post("progress")
  @HttpCode(HttpStatus.OK)
  async updateProgress(
    @Req() req: StudentReq,
    @Body()
    body: {
      courseId: string;
      lessonId: string;
      lastPositionSeconds?: number;
      completed?: boolean;
    },
  ) {
    const enrolled = await this.prisma.enrollment.findFirst({
      where: {
        studentId: req.studentUser.id,
        courseId: body.courseId,
        status: { in: ["REGISTERED", "UPCOMING", "ACTIVE", "COMPLETED"] },
      },
    });
    if (!enrolled) {
      throw new ForbiddenException("You are not enrolled in this course");
    }

    const record = await this.prisma.lessonProgress.upsert({
      where: {
        studentId_lessonId: {
          studentId: req.studentUser.id,
          lessonId: body.lessonId,
        },
      },
      create: {
        studentId: req.studentUser.id,
        courseId: body.courseId,
        lessonId: body.lessonId,
        lastPositionSeconds: Number(body.lastPositionSeconds || 0),
        completed: Boolean(body.completed),
        completedAt: body.completed ? new Date() : null,
      },
      update: {
        ...(body.lastPositionSeconds !== undefined
          ? { lastPositionSeconds: Number(body.lastPositionSeconds) }
          : {}),
        ...(body.completed !== undefined
          ? {
              completed: Boolean(body.completed),
              completedAt: body.completed ? new Date() : null,
            }
          : {}),
      },
    });

    return { progress: record };
  }

  @Post("assignments/:assignmentId/submit")
  @HttpCode(HttpStatus.OK)
  async submitAssignment(
    @Req() req: StudentReq,
    @Param("assignmentId") assignmentId: string,
    @Body() body: { submissionUrl?: string; notes?: string },
  ) {
    const assignment = await this.prisma.assignment.findUnique({
      where: { id: assignmentId },
    });
    if (!assignment) throw new NotFoundException("Assignment not found");

    const sub = await this.prisma.assignmentSubmission.upsert({
      where: {
        assignmentId_studentId: {
          assignmentId,
          studentId: req.studentUser.id,
        },
      },
      create: {
        assignmentId,
        studentId: req.studentUser.id,
        submissionUrl: body.submissionUrl || null,
        notes: body.notes || null,
        status: "SUBMITTED",
      },
      update: {
        submissionUrl: body.submissionUrl || null,
        notes: body.notes || null,
        status: "SUBMITTED",
        submittedAt: new Date(),
      },
    });

    return { submission: sub };
  }

  @Post("quizzes/:quizId/submit")
  @HttpCode(HttpStatus.OK)
  async submitQuiz(
    @Req() req: StudentReq,
    @Param("quizId") quizId: string,
    @Body() body: { answers: Record<string, number> },
  ) {
    const quiz = await this.prisma.quiz.findUnique({ where: { id: quizId } });
    if (!quiz) throw new NotFoundException("Quiz not found");

    const questions = Array.isArray(quiz.questionsJson)
      ? (quiz.questionsJson as Array<{ id?: string; correctIndex?: number }>)
      : [];
    let correct = 0;
    questions.forEach((q, idx) => {
      const key = q.id || String(idx);
      if (body.answers?.[key] === q.correctIndex) correct++;
    });

    const score = questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0;
    const passed = score >= quiz.passingScore;

    const attempt = await this.prisma.quizAttempt.create({
      data: {
        quizId,
        studentId: req.studentUser.id,
        answersJson: body.answers || {},
        score,
        passed,
      },
    });

    return { attempt, score, passed, correct, total: questions.length };
  }
}
