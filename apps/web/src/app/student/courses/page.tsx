"use client";

import React, { useEffect, useState } from "react";
import Link from "@/components/SafeLink";
import Image from "next/image";
import { Award, BookOpen, Calendar, CheckCircle2, PlayCircle, UserCheck } from "lucide-react";
import { StudentShell, StudentStatusBadge } from "@/components/student/StudentShell";
import { enrollInCourse, studentFetch } from "@/lib/student-auth";
import { COURSE_IMAGE_MAP, fetchCourses } from "@/lib/api";
import { mergePublishedDemoCourses } from "@/lib/demo-store";

function getCourseImg(course: any): string {
  return course?.imageUrl || course?.image || COURSE_IMAGE_MAP[course?.slug] || "/images/course-ai-commerce.jpg";
}

export default function StudentCoursesPage() {
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [catalogCourses, setCatalogCourses] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrollingSlug, setEnrollingSlug] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [enrollNotice, setEnrollNotice] = useState("");

  const loadCoursesData = async () => {
    try {
      const [enrRes, pubCourses] = await Promise.all([
        studentFetch<{ enrollments: any[] }>("/student/courses"),
        fetchCourses().catch(() => []),
      ]);
      const list = enrRes.enrollments || [];
      setEnrollments(list);
      if (list.length > 0 && (!selectedId || !list.some((e) => e.id === selectedId))) {
        setSelectedId(list[0].id);
      }
      setCatalogCourses(mergePublishedDemoCourses(pubCourses as any[]));
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoursesData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEnrollPublished = async (course: any) => {
    const fee = Number(course.feeAmount ?? 5000);
    if (fee > 0 && !course.__isDemoCustom) {
      window.location.assign(`/courses/${encodeURIComponent(course.slug)}/?enroll=1`);
      return;
    }
    setEnrollingSlug(course.slug);
    setEnrollNotice("");
    try {
      const res = await enrollInCourse({ courseSlug: course.slug, paymentVerified: fee === 0 });
      setEnrollNotice(res.message || "Enrolled successfully! Open the Course Player to watch lessons.");
      await loadCoursesData();
    } catch (err) {
      setEnrollNotice(err instanceof Error ? err.message : "Could not enroll.");
    } finally {
      setEnrollingSlug(null);
    }
  };

  const handlePayEnrollmentFee = async (enrollmentId: string) => {
    setPayingId(enrollmentId);
    setEnrollNotice("");
    try {
      const res = await studentFetch<{ message?: string }>(
        `/student/enrollments/${enrollmentId}/pay`,
        { method: "POST" },
      );
      setEnrollNotice(res.message || "Payment verified! Course unlocked.");
      await loadCoursesData();
    } catch (err) {
      setEnrollNotice(err instanceof Error ? err.message : "Payment verification failed.");
    } finally {
      setPayingId(null);
    }
  };

  const selected = enrollments.find((e) => e.id === selectedId) || null;

  return (
    <StudentShell
      title="My Courses & Batches"
      subtitle="Inspect your enrolled programmes, batch schedules, assigned mentors, and 5-module syllabus."
    >
      {() => (
        <div className="space-y-6">
          {loading ? (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-8 text-sm text-[#526477]">
              Loading your course registrations...
            </div>
          ) : enrollments.length === 0 ? (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-10 text-center space-y-4">
              <BookOpen className="w-10 h-10 text-[#2463A6] mx-auto" />
              <h2 className="text-lg font-bold text-[#10264A]">No Course Registrations Yet</h2>
              <p className="text-sm text-[#526477] max-w-md mx-auto">
                Browse VLearnin&apos;s industry-aligned certification programmes and click &ldquo;Register for Course&rdquo; to enroll.
              </p>
              <Link
                href="/courses"
                className="inline-flex items-center px-5 py-2.5 rounded-[12px] bg-[#17324D] text-white text-xs font-semibold uppercase tracking-wider"
              >
                Explore Programmes
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Course List */}
              <div className="lg:col-span-5 space-y-3">
                {enrollments.map((e) => {
                  const isSel = e.id === selectedId;
                  return (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => setSelectedId(e.id)}
                      className={`w-full text-left p-3.5 rounded-[16px] border transition-all cursor-pointer flex items-center gap-3.5 ${
                        isSel
                          ? "bg-[#F1F6FB] border-[#2463A6] shadow-sm"
                          : "bg-white border-[#E1E6EC] hover:border-[#2463A6]/50"
                      }`}
                    >
                      <div className="relative w-24 h-20 rounded-[12px] overflow-hidden border border-[#E1E6EC] shrink-0">
                        <Image
                          src={getCourseImg(e.course)}
                          alt={e.course?.title || "Course"}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-sm text-[#10264A] line-clamp-2">{e.course?.title}</h3>
                          <StudentStatusBadge status={e.status} />
                        </div>
                        <p className="text-xs text-[#526477] mt-1 truncate">
                          {e.batch?.name || "Batch assignment pending"}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-[#526477]">
                          <span>{e.course?.durationLabel || `${e.course?.durationHours} Hours`}</span>
                          <span>
                            {new Date(e.registeredAt).toLocaleDateString("en-IN")}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Course Detail */}
              {selected && (
                <div className="lg:col-span-7 bg-white border border-[#E1E6EC] rounded-[16px] overflow-hidden">
                  {/* Visual Course Banner */}
                  <div className="relative h-48 w-full">
                    <Image
                      src={getCourseImg(selected.course)}
                      alt={selected.course?.title || "Course"}
                      fill
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#10264A]/95 via-[#10264A]/65 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5 flex flex-wrap items-end justify-between gap-3">
                      <div className="space-y-1">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-[#C49A59] text-[10px] font-nav font-bold uppercase tracking-wider">
                          {selected.course?.category?.name || "Certification Programme"}
                        </span>
                        <h2 className="text-xl font-bold text-white">
                          {selected.course?.title}
                        </h2>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <StudentStatusBadge status={selected.status} />
                        {selected.paymentStatus === "PENDING" ? (
                          <button
                            type="button"
                            disabled={payingId === selected.id}
                            onClick={() => handlePayEnrollmentFee(selected.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#C49A59] hover:bg-[#b58b49] text-[#10264A] text-xs font-bold cursor-pointer disabled:opacity-60"
                          >
                            <span>
                              {payingId === selected.id
                                ? "Verifying Fee..."
                                : `Pay ₹${Number(selected.finalFee ?? selected.originalFee ?? 5000).toLocaleString("en-IN")} & Unlock Course`}
                            </span>
                          </button>
                        ) : (
                          <Link
                            href={`/student/learn/?course=${encodeURIComponent(selected.course?.slug || selected.courseId)}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#C49A59] hover:bg-[#b58b49] text-[#10264A] text-xs font-bold"
                          >
                            <PlayCircle className="w-4 h-4" />
                            <span>Open Course Player</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-6 space-y-6">

                  {/* Batch & Schedule Metadata */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#526477] flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#2463A6]" />
                        <span>Batch &amp; Schedule</span>
                      </p>
                      <p className="text-sm font-semibold text-[#10264A]">
                        {selected.batch?.name || "Awaiting Batch Assignment"}
                      </p>
                      <p className="text-xs text-[#526477]">
                        {selected.batch?.schedule || selected.learningMode}
                      </p>
                      {selected.batch?.startDate && (
                        <p className="text-xs text-[#2463A6] font-medium">
                          Starts {new Date(selected.batch.startDate).toLocaleDateString("en-IN")}
                        </p>
                      )}
                    </div>

                    <div className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#526477] flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-[#C49A59]" />
                        <span>Assigned Mentor</span>
                      </p>
                      <p className="text-sm font-semibold text-[#10264A]">
                        {selected.batch?.mentor?.fullName ||
                          selected.course?.mentorAssignments?.[0]?.mentor?.fullName ||
                          "VLearnin Academic Faculty"}
                      </p>
                      <p className="text-xs text-[#526477]">
                        {selected.batch?.mentor?.designation ||
                          selected.course?.mentorAssignments?.[0]?.mentor?.designation ||
                          "Industry Practitioner"}
                      </p>
                    </div>
                  </div>

                  {selected.certificate && (
                    <div className="p-4 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 text-[#15803D]">
                        <Award className="w-5 h-5 shrink-0" />
                        <div>
                          <p className="text-xs font-bold">
                            Certificate Issued: {selected.certificate.certificateId}
                          </p>
                          <p className="text-[11px]">
                            Issued on{" "}
                            {new Date(selected.certificate.issueDate).toLocaleDateString("en-IN")}
                          </p>
                        </div>
                      </div>
                      <Link
                        href="/student/certificates"
                        className="text-xs font-bold text-[#15803D] underline"
                      >
                        Download PDF →
                      </Link>
                    </div>
                  )}

                  {/* Syllabus Modules */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[#10264A] uppercase tracking-wider">
                      Programme Syllabus ({selected.course?.modules?.length || 0} Modules)
                    </h3>
                    <div className="divide-y divide-[#E1E6EC] border border-[#E1E6EC] rounded-[12px]">
                      {(selected.course?.modules || []).map((mod: any) => (
                        <div key={mod.id} className="p-4 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#10264A]">
                              Module {mod.moduleNumber}: {mod.title}
                            </p>
                            <span className="text-xs text-[#526477] shrink-0">
                              {mod.durationHours} hrs
                            </span>
                          </div>
                          {mod.summary && (
                            <p className="text-xs text-[#526477]">{mod.summary}</p>
                          )}
                          {Array.isArray(mod.topics) && mod.topics.length > 0 && (
                            <ul className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-1">
                              {mod.topics.map((t: string, idx: number) => (
                                <li
                                  key={idx}
                                  className="text-xs text-[#526477] flex items-center gap-1.5"
                                >
                                  <CheckCircle2 className="w-3 h-3 text-[#2463A6] shrink-0" />
                                  <span>{t}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                  </div>
                </div>
              )}
            </div>
          )}
          {enrollNotice && (
            <div className="p-3.5 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
              {enrollNotice}
            </div>
          )}

          {/* Published Programmes Available to Enroll */}
          {(() => {
            const enrolledSlugs = new Set(enrollments.map((e) => e.course?.slug).filter(Boolean));
            const available = catalogCourses.filter((c) => !enrolledSlugs.has(c.slug));
            if (available.length === 0) return null;
            return (
              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-nav font-bold uppercase tracking-wider text-[#526477]">
                  Available Published Programmes ({available.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {available.map((c) => (
                    <div
                      key={c.slug}
                      className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative aspect-[16/9] w-full">
                          <Image
                            src={getCourseImg(c)}
                            alt={c.title}
                            fill
                            className="object-cover"
                          />
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-[#10264A]/90 text-[#C49A59] text-[10px] font-bold uppercase tracking-wider">
                            {c.categoryName || "VLearnin Certification"}
                          </span>
                        </div>
                        <div className="p-4 space-y-1.5">
                          <h4 className="font-bold text-sm text-[#10264A]">{c.title}</h4>
                          <p className="text-xs text-[#526477] line-clamp-2">{c.summary}</p>
                        </div>
                      </div>
                      <div className="px-4 pb-4">
                        <button
                          type="button"
                          disabled={enrollingSlug === c.slug}
                          onClick={() => handleEnrollPublished(c)}
                          className="w-full py-2.5 rounded-[10px] bg-[#17324D] hover:bg-[#10264A] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                        >
                          {enrollingSlug === c.slug
                            ? "Enrolling..."
                            : Number(c.feeAmount ?? 5000) > 0
                              ? `Pay Fee (₹${Number(c.feeAmount ?? 5000).toLocaleString("en-IN")}) & Enroll`
                              : "Enroll & Unlock Videos"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </StudentShell>
  );
}
