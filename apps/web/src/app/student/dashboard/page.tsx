"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, BookOpen, Calendar, CheckCircle2, Compass, ArrowRight } from "lucide-react";
import { StudentShell, StudentStatusBadge } from "@/components/student/StudentShell";
import { studentFetch } from "@/lib/student-auth";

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

  return (
    <StudentShell
      title="Student Dashboard"
      subtitle="Track your practical certification programmes, batch schedules, and verified credentials."
    >
      {({ student }) => {
        const activeCount = enrollments.filter((e) =>
          ["ACTIVE", "REGISTERED", "UPCOMING"].includes(e.status),
        ).length;
        const completedCount = enrollments.filter((e) => e.status === "COMPLETED").length;

        return (
          <div className="space-y-6">
            {/* Welcome Card */}
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-nav font-bold uppercase tracking-wider text-[#2463A6]">
                  Welcome Back · {student.studentCode}
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-[#10264A] mt-1">
                  Hello, {student.fullName}
                </h2>
                <p className="text-sm text-[#526477] mt-1">
                  {student.collegeName || "VLearnin Academy Learner"} ·{" "}
                  {student.qualification || "Certification Track"}
                </p>
              </div>
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#17324D] hover:bg-[#10264A] text-white text-xs font-semibold uppercase tracking-wider shrink-0"
              >
                <Compass className="w-4 h-4 text-[#C49A59]" />
                <span>Browse All Programmes</span>
              </Link>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
                <div className="flex items-center justify-between text-[#526477] text-xs font-semibold">
                  <span>Registered Courses</span>
                  <BookOpen className="w-4 h-4 text-[#2463A6]" />
                </div>
                <p className="text-2xl font-bold text-[#10264A] mt-2">
                  {loading ? "—" : enrollments.length}
                </p>
              </div>
              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
                <div className="flex items-center justify-between text-[#526477] text-xs font-semibold">
                  <span>Active / Upcoming</span>
                  <Calendar className="w-4 h-4 text-[#1D4ED8]" />
                </div>
                <p className="text-2xl font-bold text-[#10264A] mt-2">
                  {loading ? "—" : activeCount}
                </p>
              </div>
              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
                <div className="flex items-center justify-between text-[#526477] text-xs font-semibold">
                  <span>Completed Programmes</span>
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                </div>
                <p className="text-2xl font-bold text-[#10264A] mt-2">
                  {loading ? "—" : completedCount}
                </p>
              </div>
              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
                <div className="flex items-center justify-between text-[#526477] text-xs font-semibold">
                  <span>Earned Certificates</span>
                  <Award className="w-4 h-4 text-[#C49A59]" />
                </div>
                <p className="text-2xl font-bold text-[#10264A] mt-2">
                  {loading ? "—" : certificates.length}
                </p>
              </div>
            </div>

            {/* Active Enrollments */}
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E1E6EC] flex items-center justify-between">
                <h3 className="text-base font-bold text-[#10264A]">My Course Registrations</h3>
                <Link
                  href="/student/courses"
                  className="text-xs font-semibold text-[#2463A6] hover:underline inline-flex items-center gap-1"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {loading ? (
                <p className="p-6 text-sm text-[#526477]">Loading your courses...</p>
              ) : enrollments.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm text-[#526477]">
                    You have not registered for any certification programmes yet.
                  </p>
                  <Link
                    href="/courses"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-[#2463A6] text-white text-xs font-semibold"
                  >
                    Explore Courses
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-[#E1E6EC]">
                  {enrollments.slice(0, 5).map((e) => (
                    <div
                      key={e.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F6]"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h4 className="font-bold text-sm text-[#10264A]">{e.course?.title}</h4>
                          <StudentStatusBadge status={e.status} />
                        </div>
                        <p className="text-xs text-[#526477]">
                          Batch: {e.batch?.name || e.batchCode || "Batch assignment pending"} ·{" "}
                          {e.batch?.schedule || e.learningMode}
                        </p>
                      </div>
                      <Link
                        href="/student/courses"
                        className="text-xs font-semibold text-[#2463A6] hover:underline shrink-0"
                      >
                        View Course Details →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Certificates */}
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E1E6EC] flex items-center justify-between">
                <h3 className="text-base font-bold text-[#10264A]">Verified Certificates</h3>
                <Link
                  href="/student/certificates"
                  className="text-xs font-semibold text-[#2463A6] hover:underline inline-flex items-center gap-1"
                >
                  <span>Manage Certificates</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {certificates.length === 0 ? (
                <p className="p-6 text-sm text-[#526477]">
                  Certificates appear here once issued by VLearnin Academic Board upon programme completion.
                </p>
              ) : (
                <div className="divide-y divide-[#E1E6EC]">
                  {certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#10264A]">
                            {cert.programmeTitle}
                          </span>
                          <StudentStatusBadge status={cert.status} />
                        </div>
                        <p className="text-xs text-[#526477] mt-1">
                          Credential ID: <span className="font-mono font-semibold">{cert.certificateId}</span> · Issued{" "}
                          {new Date(cert.issueDate).toLocaleDateString("en-IN")}
                        </p>
                      </div>
                      <Link
                        href={`/verify-certificate/${cert.certificateId}`}
                        className="text-xs font-semibold text-[#2463A6] hover:underline"
                      >
                        Verify Credential →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      }}
    </StudentShell>
  );
}
