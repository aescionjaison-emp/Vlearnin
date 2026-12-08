"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "@/components/SafeLink";
import Image from "next/image";
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Lock,
  PlayCircle,
  Video,
} from "lucide-react";
import { StudentShell, StudentStatusBadge } from "@/components/student/StudentShell";
import { SmartVideo } from "@/components/SmartVideo";
import { studentFetch } from "@/lib/student-auth";
import { validatePublicDiscountOrReferral } from "@/lib/demo-store";

function CoursePlayerContent() {
  const searchParams = useSearchParams();
  const requestedCourse = searchParams.get("course");

  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [learning, setLearning] = useState<any>(null);
  const [paymentLockError, setPaymentLockError] = useState<string>("");
  const [activeLesson, setActiveLesson] = useState<any>(null);
  const [openModuleId, setOpenModuleId] = useState<string>("");
  const [tab, setTab] = useState<"lesson" | "assignments" | "quizzes">("lesson");
  const [assignmentUrl, setAssignmentUrl] = useState("");
  const [assignmentNotes, setAssignmentNotes] = useState("");
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<any>(null);
  const [generatingCert, setGeneratingCert] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [payOpen, setPayOpen] = useState(false);
  const [payPromoCode, setPayPromoCode] = useState("");
  const [payPromoApplied, setPayPromoApplied] = useState<{ code: string; title: string; discountAmount: number; finalFee: number } | null>(null);
  const [payPromoError, setPayPromoError] = useState("");
  const [payMethod, setPayMethod] = useState("UPI / QR Code");
  const [payConfirmed, setPayConfirmed] = useState(false);
  const [payingNow, setPayingNow] = useState(false);

  useEffect(() => {
    studentFetch<{ enrollments: any[] }>("/student/courses")
      .then((res) => {
        const list = res.enrollments || [];
        setEnrollments(list);
        const match = requestedCourse
          ? list.find(
              (e) =>
                e.courseId === requestedCourse || e.course?.slug === requestedCourse,
            )
          : list[0];
        if (match) setSelectedCourseId(match.courseId);
      })
      .catch(() => {});
  }, [requestedCourse]);

  const loadLearning = async (courseId: string) => {
    if (!courseId) return;
    setPaymentLockError("");
    try {
      const data = await studentFetch(`/student/learning/${courseId}`);
      setLearning(data);
      const mods: any[] = data.enrollment?.course?.modules || [];
      const firstMod = mods[0];
      const lessonsInCourse = mods.flatMap((m) => m.lessons || []);
      if (firstMod) {
        setOpenModuleId(firstMod.id);
      }
      setActiveLesson((prev: any) =>
        prev && lessonsInCourse.some((l) => l.id === prev.id)
          ? prev
          : lessonsInCourse[0] || null,
      );
    } catch (err) {
      setLearning(null);
      setPaymentLockError(
        err instanceof Error
          ? err.message
          : "Fee payment is required before opening this course.",
      );
    }
  };

  useEffect(() => {
    if (selectedCourseId) loadLearning(selectedCourseId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCourseId]);

  const modules: any[] = learning?.enrollment?.course?.modules || [];
  const allLessons = modules.flatMap((m) => m.lessons || []);
  const completedSet = new Set(
    (learning?.progress || []).filter((p: any) => p.completed).map((p: any) => p.lessonId),
  );
  const activeIdx = allLessons.findIndex((l) => l.id === activeLesson?.id);

  const isLessonUnlocked = (lessonId: string) => {
    const idx = allLessons.findIndex((l) => l.id === lessonId);
    if (idx <= 0) return true;
    return completedSet.has(lessonId) || completedSet.has(allLessons[idx - 1].id);
  };

  const canGoNext =
    activeIdx >= 0 &&
    activeIdx < allLessons.length - 1 &&
    completedSet.has(activeLesson?.id);

  const handleMarkComplete = async () => {
    if (!activeLesson || !learning?.enrollment?.courseId) return;
    await studentFetch("/student/progress", {
      method: "POST",
      body: JSON.stringify({
        courseId: learning.enrollment.courseId,
        lessonId: activeLesson.id,
        completed: true,
      }),
    });
    setFeedback(`Completed "${activeLesson.title}". Next lesson is now unlocked!`);
    await loadLearning(selectedCourseId);
  };

  const handleAssignmentSubmit = async (assignmentId: string) => {
    await studentFetch(`/student/assignments/${assignmentId}/submit`, {
      method: "POST",
      body: JSON.stringify({ submissionUrl: assignmentUrl, notes: assignmentNotes }),
    });
    setFeedback("Assignment submitted successfully.");
    await loadLearning(selectedCourseId);
  };

  const handleQuizSubmit = async (quizId: string) => {
    const res = await studentFetch(`/student/quizzes/${quizId}/submit`, {
      method: "POST",
      body: JSON.stringify({ answers: quizAnswers }),
    });
    setQuizResult(res);
    await loadLearning(selectedCourseId);
  };

  const allLessonsDone =
    (learning?.totalLessonCount || 0) > 0 &&
    (learning?.completedLessonCount || 0) >= (learning?.totalLessonCount || 0);
  const assessmentPassed = Boolean(
    quizResult?.passed ||
      (learning?.quizzes || []).some((q: any) =>
        (q.attempts || []).some((a: any) => a.passed),
      ),
  );

  const handleGenerateCertificate = async () => {
    if (!learning?.enrollment?.courseId) return;
    setGeneratingCert(true);
    try {
      const res = await studentFetch<{ certificate: any }>("/student/certificates/generate", {
        method: "POST",
        body: JSON.stringify({ courseId: learning.enrollment.courseId }),
      });
      setFeedback(`Certificate ${res.certificate?.certificateId || ""} generated successfully!`);
      await loadLearning(selectedCourseId);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Unable to generate certificate yet.");
    } finally {
      setGeneratingCert(false);
    }
  };

  return (
    <StudentShell
      title="Course Learning Player"
      subtitle="Watch lesson videos, complete practical exercises, and track real progress."
    >
      {() => (
        <div className="space-y-5">
          {feedback && (
            <div className="p-3 rounded-[10px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D] flex items-center justify-between">
              <span>{feedback}</span>
              <button type="button" onClick={() => setFeedback("")} className="underline cursor-pointer">
                Dismiss
              </button>
            </div>
          )}

          {enrollments.length === 0 ? (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-10 text-center space-y-3">
              <p className="text-sm text-[#526477]">Enroll in a programme to unlock the Course Player.</p>
              <Link
                href="/courses"
                className="inline-flex px-5 py-2.5 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold"
              >
                Explore Courses
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left 8 Cols: Video / Content Player */}
              <div className="lg:col-span-8 space-y-5">
                <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-4 flex flex-wrap items-center justify-between gap-3">
                  <select
                    value={selectedCourseId}
                    onChange={(e) => {
                      setActiveLesson(null);
                      setSelectedCourseId(e.target.value);
                    }}
                    className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold bg-white"
                  >
                    {enrollments.map((e) => (
                      <option key={e.id} value={e.courseId}>
                        {e.course?.title}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-semibold text-[#2463A6]">
                      {learning?.completedLessonCount || 0} / {learning?.totalLessonCount || 0} lessons completed ({learning?.completionPercent || 0}%)
                    </span>
                  </div>
                </div>

                {/* Video / Lesson Viewport */}
                {paymentLockError ? (() => {
                  const lockedEnr = enrollments.find((e) => e.courseId === selectedCourseId) || enrollments[0];
                  const origFee = Number(lockedEnr?.originalFee ?? lockedEnr?.course?.feeAmount ?? 5000);
                  const discAmt = payPromoApplied ? payPromoApplied.discountAmount : Number(lockedEnr?.discountAmount ?? 0);
                  const payableFee = payPromoApplied ? payPromoApplied.finalFee : Math.max(0, Number(lockedEnr?.finalFee ?? origFee) - (payPromoApplied ? 0 : 0));

                  return (
                  <div className="bg-white border-2 border-[#C49A59] rounded-[16px] p-8 space-y-5">
                    <div className="text-center space-y-3">
                      <Lock className="w-10 h-10 text-[#C49A59] mx-auto" />
                      <h3 className="text-lg font-bold text-[#10264A]">Course Locked — Fee Payment Required</h3>
                      <p className="text-sm text-[#526477] max-w-md mx-auto">{paymentLockError}</p>
                      {!payOpen && (
                        <button
                          type="button"
                          onClick={() => {
                            setPayPromoError("");
                            setPayConfirmed(false);
                            setPayOpen(true);
                          }}
                          className="inline-flex items-center px-6 py-3 rounded-[10px] bg-[#17324D] hover:bg-[#10264A] text-white text-xs font-bold cursor-pointer"
                        >
                          Pay &amp; Unlock the Course
                        </button>
                      )}
                    </div>

                    {payOpen && lockedEnr && (
                      <div className="max-w-lg mx-auto p-5 rounded-[14px] bg-[#FAF9F6] border border-[#E1E6EC] space-y-4">
                        <div className="flex items-center justify-between border-b border-[#E1E6EC] pb-3">
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#2463A6]">
                              Course Fee Checkout
                            </p>
                            <h4 className="text-sm font-bold text-[#10264A]">
                              {lockedEnr.course?.title}
                            </h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPayOpen(false)}
                            className="text-xs text-[#526477] underline cursor-pointer"
                          >
                            Close
                          </button>
                        </div>

                        <div className="flex gap-2">
                          <input
                            placeholder="Discount or Referral Code (e.g. VLEARNIN20)"
                            value={payPromoCode}
                            onChange={(e) => setPayPromoCode(e.target.value.toUpperCase())}
                            className="flex-1 px-3 py-2 rounded-lg border border-[#D8E2EE] bg-white text-xs font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setPayPromoError("");
                              try {
                                const res = validatePublicDiscountOrReferral(payPromoCode, lockedEnr.courseId, origFee);
                                setPayPromoApplied(res);
                              } catch (err) {
                                setPayPromoApplied(null);
                                setPayPromoError(err instanceof Error ? err.message : "Invalid code");
                              }
                            }}
                            className="px-4 py-2 rounded-lg bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
                          >
                            Apply
                          </button>
                        </div>
                        {payPromoError && <p className="text-xs text-[#B91C1C] font-medium">{payPromoError}</p>}
                        {payPromoApplied && (
                          <p className="text-xs text-[#15803D] font-semibold">
                            Applied: {payPromoApplied.title} (-₹{payPromoApplied.discountAmount.toLocaleString("en-IN")})
                          </p>
                        )}

                        <div className="p-3 rounded-lg bg-white border border-[#E1E6EC] text-xs space-y-1">
                          <div className="flex justify-between">
                            <span>Original Course Fee</span>
                            <span>₹{origFee.toLocaleString("en-IN")}</span>
                          </div>
                          <div className="flex justify-between text-[#15803D]">
                            <span>Discount</span>
                            <span>-₹{discAmt.toLocaleString("en-IN")}</span>
                          </div>
                          <div className="flex justify-between font-bold text-sm pt-1 border-t border-[#E1E6EC]">
                            <span>Final Payable Fee</span>
                            <span>₹{payableFee.toLocaleString("en-IN")}</span>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#10264A] mb-1">
                            Payment Method
                          </label>
                          <select
                            value={payMethod}
                            onChange={(e) => setPayMethod(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-[#D8E2EE] bg-white text-xs text-[#10264A]"
                          >
                            <option value="UPI / QR Code">UPI / QR Code</option>
                            <option value="Debit / Credit Card">Debit / Credit Card</option>
                            <option value="Net Banking">Net Banking</option>
                          </select>
                        </div>

                        {payableFee > 0 && (
                          <label className="flex items-center gap-2 text-xs font-medium text-[#10264A] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={payConfirmed}
                              onChange={(e) => setPayConfirmed(e.target.checked)}
                            />
                            <span>
                              I confirm payment of ₹{payableFee.toLocaleString("en-IN")} via {payMethod} to unlock this course.
                            </span>
                          </label>
                        )}

                        <button
                          type="button"
                          disabled={payingNow || (payableFee > 0 && !payConfirmed)}
                          onClick={async () => {
                            setPayingNow(true);
                            setFeedback("");
                            try {
                              await studentFetch(`/student/enrollments/${lockedEnr.id}/pay`, {
                                method: "POST",
                                body: JSON.stringify({
                                  discountCode: payPromoApplied?.code,
                                  paymentMethod: payMethod,
                                }),
                              });
                              setPayOpen(false);
                              const refreshed = await studentFetch<{ enrollments: any[] }>("/student/courses");
                              setEnrollments(refreshed.enrollments || []);
                              await loadLearning(selectedCourseId);
                              setFeedback("Fee payment verified! Your course lessons are now unlocked.");
                            } catch (err) {
                              setPayPromoError(err instanceof Error ? err.message : "Payment failed.");
                            } finally {
                              setPayingNow(false);
                            }
                          }}
                          className="w-full py-3 rounded-[10px] bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          {payingNow ? "Verifying Payment..." : `Pay ₹${payableFee.toLocaleString("en-IN")} & Unlock Course`}
                        </button>
                      </div>
                    )}
                  </div>
                  );
                })() : (
                <div className="bg-[#10264A] rounded-[16px] overflow-hidden border border-[#17324D] shadow-sm">
                  {activeLesson?.videoUrl ? (
                    <SmartVideo
                      key={activeLesson.id}
                      src={activeLesson.videoUrl}
                      strictMode
                      initialTimeSeconds={
                        Number(
                          (learning?.progress || []).find((p: any) => p.lessonId === activeLesson.id)
                            ?.lastPositionSeconds || 0,
                        )
                      }
                      onProgressSave={(sec) => {
                        if (!learning?.enrollment?.courseId) return;
                        studentFetch("/student/progress", {
                          method: "POST",
                          body: JSON.stringify({
                            courseId: learning.enrollment.courseId,
                            lessonId: activeLesson.id,
                            completed: completedSet.has(activeLesson.id),
                            lastPositionSeconds: sec,
                          }),
                        }).catch(() => {});
                      }}
                      onVideoEnded={handleMarkComplete}
                      className="w-full aspect-video bg-black"
                    />
                  ) : (
                    <div className="relative aspect-video w-full flex flex-col items-center justify-center text-white p-8 text-center">
                      <Image
                        src={activeLesson?.videoThumbnailUrl || "/images/course-ai-commerce.jpg"}
                        alt={activeLesson?.title || "Lesson"}
                        fill
                        className="object-cover opacity-30"
                      />
                      <div className="relative z-10 max-w-lg space-y-3">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#C49A59] text-[11px] font-bold uppercase tracking-wider">
                          {activeLesson?.lessonType || "LESSON"}
                        </span>
                        <h2 className="text-xl sm:text-2xl font-bold">
                          {activeLesson?.title || "Select a lesson from the curriculum"}
                        </h2>
                        <p className="text-xs sm:text-sm text-white/80">
                          {activeLesson?.contentBody || activeLesson?.description}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
                )}

                {/* Controls Bar */}
                {activeLesson && (
                  <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[#10264A]">{activeLesson.title}</h3>
                      <p className="text-xs text-[#526477] mt-0.5">{activeLesson.description}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={activeIdx <= 0}
                        onClick={() => setActiveLesson(allLessons[activeIdx - 1])}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Previous</span>
                      </button>
                      <button
                        type="button"
                        disabled={
                          completedSet.has(activeLesson.id) ||
                          (activeLesson.lessonType === "VIDEO" && Boolean(activeLesson.videoUrl))
                        }
                        onClick={handleMarkComplete}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] text-xs font-semibold ${
                          completedSet.has(activeLesson.id)
                            ? "bg-[#ECFDF3] text-[#15803D] border border-[#BBF7D0]"
                            : activeLesson.lessonType === "VIDEO" && activeLesson.videoUrl
                              ? "bg-[#F1F6FB] text-[#526477] border border-[#D8E2EE] cursor-not-allowed"
                              : "bg-[#17324D] text-white cursor-pointer"
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {completedSet.has(activeLesson.id)
                            ? "Completed"
                            : activeLesson.lessonType === "VIDEO" && activeLesson.videoUrl
                              ? "Watch Full Video to Complete"
                              : "Mark as Complete"}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={!canGoNext}
                        onClick={() => setActiveLesson(allLessons[activeIdx + 1])}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Course Completion & Certificate Generation Card */}
                {learning && (
                  <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#2463A6] flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-[#C49A59]" />
                        <span>Course Completion &amp; Official Certificate</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className={allLessonsDone ? "text-[#15803D] font-semibold" : "text-[#526477]"}>
                          {allLessonsDone ? "✓" : "○"} Lessons: {learning.completedLessonCount || 0}/{learning.totalLessonCount || 0}
                        </span>
                        <span className={assessmentPassed ? "text-[#15803D] font-semibold" : "text-[#526477]"}>
                          {assessmentPassed ? "✓ Assessment Passed" : "○ Assessment Pending"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {!assessmentPassed && (
                        <button
                          type="button"
                          onClick={() => setTab("quizzes")}
                          className="px-4 py-2 rounded-[10px] border border-[#2463A6] text-[#2463A6] text-xs font-semibold cursor-pointer"
                        >
                          Take Assessment →
                        </button>
                      )}
                      {learning.certificate ? (
                        <Link
                          href="/student/certificates/"
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] bg-[#ECFDF3] border border-[#BBF7D0] text-[#15803D] text-xs font-bold"
                        >
                          <Award className="w-4 h-4" />
                          <span>View Certificate ({learning.certificate.certificateId})</span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled={!allLessonsDone || !assessmentPassed || generatingCert}
                          onClick={handleGenerateCertificate}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] bg-[#C49A59] hover:bg-[#b58b4b] text-[#10264A] text-xs font-bold disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Award className="w-4 h-4" />
                          <span>
                            {generatingCert ? "Generating..." : "Generate My Certificate"}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Lesson / Assignments / Quizzes Tabs */}
                <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-4">
                  <div className="flex gap-2 border-b border-[#E1E6EC] pb-3">
                    {[
                      { id: "lesson", label: "Lesson Notes" },
                      { id: "assignments", label: `Assignments (${learning?.assignments?.length || 0})` },
                      { id: "quizzes", label: `Assessments (${learning?.quizzes?.length || 0})` },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id as any)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          tab === t.id ? "bg-[#17324D] text-white" : "text-[#526477] hover:bg-[#FAF9F6]"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {tab === "lesson" && (
                    <p className="text-sm text-[#526477] leading-relaxed">
                      {activeLesson?.contentBody ||
                        activeLesson?.description ||
                        "Follow along with the mentor walkthrough and complete the practical module exercise."}
                    </p>
                  )}

                  {tab === "assignments" && (
                    <div className="space-y-4">
                      {(learning?.assignments || []).map((a: any) => (
                        <div key={a.id} className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="font-bold text-sm text-[#10264A]">{a.title}</h4>
                            {a.submission && <StudentStatusBadge status={a.submission.status} />}
                          </div>
                          <p className="text-xs text-[#526477]">{a.instructions}</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              placeholder="Project / Drive Link"
                              value={assignmentUrl}
                              onChange={(e) => setAssignmentUrl(e.target.value)}
                              className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white"
                            />
                            <input
                              placeholder="Submission Notes"
                              value={assignmentNotes}
                              onChange={(e) => setAssignmentNotes(e.target.value)}
                              className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAssignmentSubmit(a.id)}
                            className="px-4 py-2 rounded-lg bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
                          >
                            Submit Assignment
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {tab === "quizzes" && (
                    <div className="space-y-4">
                      {(learning?.quizzes || []).map((q: any) => (
                        <div key={q.id} className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] space-y-4">
                          <h4 className="font-bold text-sm text-[#10264A] flex items-center gap-2">
                            <ClipboardCheck className="w-4 h-4 text-[#2463A6]" />
                            <span>{q.title}</span>
                          </h4>
                          {(q.questionsJson || []).map((ques: any, qIdx: number) => (
                            <div key={ques.id || qIdx} className="space-y-2">
                              <p className="text-xs font-semibold text-[#10264A]">
                                {qIdx + 1}. {ques.prompt}
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {(ques.options || []).map((opt: string, oIdx: number) => (
                                  <label
                                    key={oIdx}
                                    className="flex items-center gap-2 p-2.5 rounded-lg bg-white border border-[#E1E6EC] text-xs cursor-pointer"
                                  >
                                    <input
                                      type="radio"
                                      name={ques.id || String(qIdx)}
                                      checked={quizAnswers[ques.id || String(qIdx)] === oIdx}
                                      onChange={() =>
                                        setQuizAnswers((prev) => ({
                                          ...prev,
                                          [ques.id || String(qIdx)]: oIdx,
                                        }))
                                      }
                                    />
                                    <span>{opt}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => handleQuizSubmit(q.id)}
                            className="px-4 py-2 rounded-lg bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
                          >
                            Submit Assessment
                          </button>
                          {quizResult && (
                            <div
                              className={`p-3 rounded-lg text-xs font-semibold ${
                                quizResult.passed
                                  ? "bg-[#ECFDF3] text-[#15803D]"
                                  : "bg-[#FFFBEB] text-[#B45309]"
                              }`}
                            >
                              Score: {quizResult.score}% ({quizResult.correct}/{quizResult.total}) ·{" "}
                              {quizResult.passed ? "PASSED" : "TRY AGAIN"}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right 4 Cols: Expandable Course Curriculum */}
              <div className="lg:col-span-4 bg-white border border-[#E1E6EC] rounded-[16px] overflow-hidden h-fit">
                <div className="px-5 py-4 border-b border-[#E1E6EC] bg-[#FAF9F6]">
                  <h3 className="text-sm font-bold text-[#10264A]">Course Curriculum</h3>
                  <p className="text-[11px] text-[#526477]">
                    {modules.length} modules · {allLessons.length} lessons
                  </p>
                </div>
                <div className="divide-y divide-[#E1E6EC]">
                  {modules.map((m) => {
                    const isOpen = openModuleId === m.id;
                    return (
                      <div key={m.id}>
                        <button
                          type="button"
                          onClick={() => setOpenModuleId(isOpen ? "" : m.id)}
                          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#FAF9F6] cursor-pointer"
                        >
                          <div>
                            <p className="text-xs font-bold text-[#10264A]">
                              Module {m.moduleNumber}: {m.title}
                            </p>
                            <p className="text-[11px] text-[#526477]">
                              {(m.lessons || []).length} lessons · {m.durationHours}h
                            </p>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-[#526477] transition-transform ${
                              isOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="bg-[#F7F8FA] divide-y divide-[#E1E6EC]">
                            {(m.lessons || []).map((l: any) => {
                              const isCurrent = activeLesson?.id === l.id;
                              const isDone = completedSet.has(l.id);
                              const unlocked = isLessonUnlocked(l.id);
                              return (
                                <button
                                  key={l.id}
                                  type="button"
                                  disabled={!unlocked}
                                  onClick={() => {
                                    if (unlocked) setActiveLesson(l);
                                  }}
                                  className={`w-full px-5 py-3 flex items-center gap-3 text-left text-xs transition-colors ${
                                    !unlocked
                                      ? "opacity-50 cursor-not-allowed text-[#718096]"
                                      : isCurrent
                                        ? "bg-[#F1F6FB] border-l-4 border-[#2463A6] font-semibold text-[#10264A] cursor-pointer"
                                        : "hover:bg-white text-[#526477] cursor-pointer"
                                  }`}
                                >
                                  {isDone ? (
                                    <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                                  ) : !unlocked ? (
                                    <Lock className="w-4 h-4 text-[#94A3B8] shrink-0" />
                                  ) : l.lessonType === "VIDEO" ? (
                                    <Video className="w-4 h-4 text-[#2463A6] shrink-0" />
                                  ) : (
                                    <FileText className="w-4 h-4 text-[#C49A59] shrink-0" />
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <p className="truncate text-[#10264A]">{l.title}</p>
                                    <p className="text-[10px] text-[#718096]">
                                      {!unlocked ? "Locked · Finish previous lesson · " : ""}
                                      {l.lessonType} · {Math.max(1, Math.round((l.durationSeconds || 300) / 60))} min
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </StudentShell>
  );
}

export default function StudentLearnPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF9F6]" />}>
      <CoursePlayerContent />
    </Suspense>
  );
}
