"use client";

import React, { useEffect, useState } from "react";
import Link from "@/components/SafeLink";
import Image from "next/image";
import { Award, BookOpen, Calendar, CheckCircle2, Compass, PlayCircle } from "lucide-react";
import { StudentShell, StudentStatusBadge } from "@/components/student/StudentShell";
import { COURSE_IMAGE_MAP } from "@/lib/api";
import { studentFetch } from "@/lib/student-auth";

function ProgressRing({ percent }: { percent: number }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, percent)) / 100) * circumference;
  return (
    <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="#E1E6EC" strokeWidth="5" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="#2463A6"
          strokeWidth="5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-xs font-bold text-[#10264A]">{percent}%</span>
    </div>
  );
}

export default function StudentDashboardPage() {
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      studentFetch<{ enrollments: any[] }>("/student/courses"),
      studentFetch<{ certificates: any[] }>("/student/certificates"),
    ])
      .then(([cRes, certRes]) => {
        setEnrollments(cRes.enrollments || []);
        setCertificates(certRes.certificates || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const continueCourse =
    enrollments.find((e) => e.status === "ACTIVE") || enrollments[0] || null;

  return (
    <StudentShell
      title="Student Learning Portal"
      subtitle="Continue your practical industry certification programmes, video lessons, and credentials."
    >
      {({ student }) => {
        const activeCount = enrollments.filter((e) =>
          ["ACTIVE", "REGISTERED", "UPCOMING"].includes(e.status),
        ).length;
        const completedCount = enrollments.filter((e) => e.status === "COMPLETED").length;

        return (
          <div className="space-y-8">
            {/* Visual Welcome Banner */}
            <div className="relative rounded-[18px] overflow-hidden bg-[#10264A] text-white border border-[#17324D] shadow-sm">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
                <div className="lg:col-span-7 p-6 sm:p-8 space-y-3">
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-[#C49A59]/50 text-[#C49A59] text-[11px] font-nav font-bold uppercase tracking-wider">
                    {student.studentCode} Ã‚Â· {student.qualification || "Certification Track"}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold text-white">
                    Welcome back, {student.fullName}
                  </h2>
                  <p className="text-sm text-white/80 max-w-xl">
                    {student.collegeName || "VLearnin Academy Learner"} Ã‚Â· Stay consistent with your mentor-guided lessons and capstone evaluations.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-3">
                    {continueCourse && (
                      <a
                        href={`/student/learn/?course=${encodeURIComponent(continueCourse.course?.slug || continueCourse.courseId)}`}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#C49A59] hover:bg-[#b58b4b] text-[#10264A] text-xs font-bold uppercase tracking-wider"
                      >
                        <PlayCircle className="w-4 h-4" />
                        <span>Resume Learning</span>
                      </a>
                    )}
                    <a
                      href="/courses/"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-white/10 hover:bg-white/20 text-white text-xs font-semibold uppercase tracking-wider border border-white/20"
                    >
                      <Compass className="w-4 h-4 text-[#C49A59]" />
                      <span>Explore Courses</span>
                    </a>
                  </div>
                </div>
                <div className="hidden lg:block lg:col-span-5 relative h-60">
                  <Image
                    src="/images/hero-1.jpg"
                    alt="VLearnin practical certification learning"
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#10264A] via-[#10264A]/40 to-transparent" />
                </div>
              </div>
            </div>

            {/* Real Learning KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                  <span>My Courses</span>
                  <BookOpen className="w-4 h-4 text-[#2463A6]" />
                </div>
                <p className="text-2xl font-bold text-[#10264A] mt-2">
                  {loading ? "Ã¢â‚¬â€" : enrollments.length}
                </p>
              </div>
              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                  <span>In Progress</span>
                  <Calendar className="w-4 h-4 text-[#1D4ED8]" />
                </div>
                <p className="text-2xl font-bold text-[#10264A] mt-2">
                  {loading ? "Ã¢â‚¬â€" : activeCount}
                </p>
              </div>
              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                  <span>Completed</span>
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                </div>
                <p className="text-2xl font-bold text-[#10264A] mt-2">
                  {loading ? "Ã¢â‚¬â€" : completedCount}
                </p>
              </div>
              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                  <span>Certificates</span>
                  <Award className="w-4 h-4 text-[#C49A59]" />
                </div>
                <p className="text-2xl font-bold text-[#10264A] mt-2">
                  {loading ? "Ã¢â‚¬â€" : certificates.length}
                </p>
              </div>
            </div>

            {/* Continue Learning Featured Card */}
            {continueCourse && (
              <div className="space-y-3">
                <h3 className="text-sm font-nav font-bold uppercase tracking-wider text-[#526477]">
                  Continue Learning
                </h3>
                <div className="bg-white border border-[#E1E6EC] rounded-[18px] p-5 sm:p-6 flex flex-col md:flex-row items-center gap-6 shadow-xs">
                  <div className="relative w-full md:w-64 aspect-[16/10] rounded-[12px] overflow-hidden shrink-0 border border-[#E1E6EC]">
                    <Image
                      src={
                        continueCourse.course?.imageUrl ||
                        COURSE_IMAGE_MAP[continueCourse.course?.slug] ||
                        "/images/domain-analytics.jpg"
                      }
                      alt={continueCourse.course?.title || "Course"}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 space-y-2 w-full">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <StudentStatusBadge status={continueCourse.status} />
                      <span className="text-xs text-[#526477]">
                        {continueCourse.batch?.name || "Active Cohort"}
                      </span>
                    </div>
                    <h4 className="text-xl font-bold text-[#10264A]">
                      {continueCourse.course?.title}
                    </h4>
                    <p className="text-xs text-[#526477] line-clamp-2">
                      {continueCourse.course?.summary}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <ProgressRing percent={continueCourse.status === "COMPLETED" ? 100 : 40} />
                    <a
                      href={`/student/learn/?course=${encodeURIComponent(continueCourse.course?.slug || continueCourse.courseId)}`}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] bg-[#17324D] hover:bg-[#10264A] text-white text-xs font-semibold"
                    >
                      <PlayCircle className="w-4 h-4 text-[#C49A59]" />
                      <span>Continue Learning</span>
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* My Learning Image Cards */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-nav font-bold uppercase tracking-wider text-[#526477]">
                  My Learning ({enrollments.length})
                </h3>
                <a href="/student/courses/" className="text-xs font-semibold text-[#2463A6] hover:underline">
                  View Full Schedule Ã¢â€ â€™
                </a>
              </div>
              {enrollments.length === 0 ? (
                <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-10 text-center space-y-3">
                  <p className="text-sm text-[#526477]">You haven&apos;t enrolled in any courses yet.</p>
                  <a
                    href="/courses/"
                    className="inline-flex items-center px-5 py-2.5 rounded-[12px] bg-[#17324D] text-white text-xs font-semibold"
                  >
                    Explore Programmes
                  </a>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {enrollments.map((e) => {
                    const thumb =
                      e.course?.imageUrl ||
                      COURSE_IMAGE_MAP[e.course?.slug] ||
                      "/images/hero-1.jpg";
                    const pct = e.status === "COMPLETED" ? 100 : 35;
                    return (
                      <div
                        key={e.id}
                        className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-hidden flex flex-col justify-between hover:border-[#2463A6]/60 transition-colors"
                      >
                        <div>
                          <div className="relative aspect-[16/9] w-full bg-[#F1F6FB]">
                            <Image src={thumb} alt={e.course?.title || "Course"} fill className="object-cover" />
                            <div className="absolute top-3 right-3">
                              <StudentStatusBadge status={e.status} />
                            </div>
                          </div>
                          <div className="p-5 space-y-2">
                            <h4 className="font-bold text-base text-[#10264A] line-clamp-1">
                              {e.course?.title}
                            </h4>
                            <p className="text-xs text-[#526477]">
                              Mentor: {e.batch?.mentor?.fullName || "VLearnin Faculty"}
                            </p>
                            <div className="pt-2 space-y-1">
                              <div className="flex justify-between text-[11px] font-semibold text-[#526477]">
                                <span>Course Progress</span>
                                <span className="text-[#10264A]">{pct}%</span>
                              </div>
                              <div className="w-full h-2 bg-[#F1F6FB] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#2463A6] rounded-full"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="px-5 pb-5">
                          <a
                            href={`/student/learn/?course=${encodeURIComponent(e.course?.slug || e.courseId)}`}
                            className="w-full py-2.5 rounded-[10px] bg-[#F1F6FB] hover:bg-[#2463A6] text-[#10264A] hover:text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                          >
                            <PlayCircle className="w-4 h-4" />
                            <span>Open Course Player</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      }}
    </StudentShell>
  );
}
