"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  GraduationCap,
  Inbox,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminFetch("/admin/analytics")
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const m = data?.metrics || {};
  const popularity: Array<{ courseId: string; title: string; enrollments: number }> =
    data?.coursePopularity || [];
  const maxEnrollments = Math.max(1, ...popularity.map((p) => p.enrollments));

  return (
    <AdminShell
      title="Administrator Dashboard"
      subtitle="Live operational metrics, course enrollment analytics, and system audit activity."
    >
      {() => (
        <div className="space-y-6">
          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                <span>Total Students</span>
                <Users className="w-4 h-4 text-[#2463A6]" />
              </div>
              <p className="text-2xl font-bold text-[#10264A] mt-2">
                {loading ? "—" : m.totalStudents ?? 0}
              </p>
              <p className="text-[11px] text-[#15803D] mt-1 font-medium">
                {m.activeStudents ?? 0} active accounts
              </p>
            </div>

            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                <span>Published Courses</span>
                <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
              </div>
              <p className="text-2xl font-bold text-[#10264A] mt-2">
                {loading ? "—" : m.publishedCourses ?? 0}
              </p>
              <p className="text-[11px] text-[#526477] mt-1">
                {m.totalBatches ?? 0} scheduled batches
              </p>
            </div>

            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                <span>Active Enrollments</span>
                <GraduationCap className="w-4 h-4 text-[#C49A59]" />
              </div>
              <p className="text-2xl font-bold text-[#10264A] mt-2">
                {loading ? "—" : m.activeEnrollments ?? 0}
              </p>
              <p className="text-[11px] text-[#526477] mt-1">
                {m.totalMentors ?? 0} active mentors
              </p>
            </div>

            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                <span>Issued Certificates</span>
                <Award className="w-4 h-4 text-[#15803D]" />
              </div>
              <p className="text-2xl font-bold text-[#10264A] mt-2">
                {loading ? "—" : m.activeCertificates ?? 0}
              </p>
              <p className="text-[11px] text-[#B45309] mt-1 font-medium">
                {m.pendingEnquiries ?? 0} new enquiries
              </p>
            </div>
          </div>

          {/* Charts + Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#10264A] flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#2463A6]" />
                    <span>Course Enrollment Distribution</span>
                  </h2>
                  <p className="text-xs text-[#526477]">Live count of enrollments per published programme</p>
                </div>
                <Link href="/admin/courses" className="text-xs font-semibold text-[#2463A6] hover:underline">
                  Manage Courses →
                </Link>
              </div>

              {popularity.length === 0 ? (
                <p className="text-sm text-[#526477] py-6">No course enrollment data yet.</p>
              ) : (
                <div className="space-y-3 pt-2">
                  {popularity.map((item) => {
                    const pct = Math.round((item.enrollments / maxEnrollments) * 100);
                    return (
                      <div key={item.courseId} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#10264A] truncate pr-4">
                            {item.title}
                          </span>
                          <span className="font-mono font-bold text-[#2463A6] shrink-0">
                            {item.enrollments}
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-[#F1F6FB] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#2463A6] rounded-full transition-all"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-4">
              <h2 className="text-base font-bold text-[#10264A]">Quick Management Actions</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Link
                  href="/admin/students"
                  className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] hover:border-[#2463A6] transition-colors"
                >
                  <Users className="w-5 h-5 text-[#2463A6]" />
                  <p className="text-sm font-bold text-[#10264A] mt-2">Students</p>
                  <p className="text-[11px] text-[#526477]">Enrollments &amp; accounts</p>
                </Link>
                <Link
                  href="/admin/certificates"
                  className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] hover:border-[#2463A6] transition-colors"
                >
                  <Award className="w-5 h-5 text-[#C49A59]" />
                  <p className="text-sm font-bold text-[#10264A] mt-2">Certificates</p>
                  <p className="text-[11px] text-[#526477]">Designer &amp; bulk ZIP</p>
                </Link>
                <Link
                  href="/admin/visual-editor"
                  className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] hover:border-[#2463A6] transition-colors"
                >
                  <UserCheck className="w-5 h-5 text-[#15803D]" />
                  <p className="text-sm font-bold text-[#10264A] mt-2">Visual Editor</p>
                  <p className="text-[11px] text-[#526477]">Live site drafts &amp; publish</p>
                </Link>
                <Link
                  href="/admin/backup"
                  className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] hover:border-[#2463A6] transition-colors"
                >
                  <Inbox className="w-5 h-5 text-[#1D4ED8]" />
                  <p className="text-sm font-bold text-[#10264A] mt-2">Excel &amp; Backup</p>
                  <p className="text-[11px] text-[#526477]">Export, import &amp; restore</p>
                </Link>
              </div>
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E1E6EC] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#10264A]">Recent Audit Activity</h2>
              <span className="text-xs text-[#526477]">Real-time database log</span>
            </div>
            <div className="divide-y divide-[#E1E6EC]">
              {(data?.recentActivity || []).length === 0 ? (
                <p className="p-6 text-sm text-[#526477]">No audit entries recorded yet.</p>
              ) : (
                data.recentActivity.map((log: any) => (
                  <div
                    key={log.id}
                    className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-3 flex-wrap">
                      <AdminStatusBadge status={log.result || "SUCCESS"} />
                      <span className="font-mono font-bold text-[#10264A]">{log.action}</span>
                      <span className="text-[#526477]">
                        {log.entityType} {log.actorEmail ? `by ${log.actorEmail}` : ""}
                      </span>
                    </div>
                    <span className="text-[#718096]">
                      {new Date(log.createdAt).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
