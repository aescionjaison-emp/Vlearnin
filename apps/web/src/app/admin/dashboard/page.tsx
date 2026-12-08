"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  Award,
  BookOpen,
  CheckCircle2,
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

  const QUICK_STUDIOS = [
    {
      title: "Visual Website Editor",
      desc: "Edit the live VLearnin website visually across desktop, tablet & mobile.",
      href: "/admin/visual-editor/",
      cta: "Open Visual Editor",
      image: "/images/hero-1.jpg",
    },
    {
      title: "6-Step Course Builder",
      desc: `${m.publishedCourses ?? 0} published · ${m.totalCourses ?? 0} total courses.`,
      href: "/admin/courses/",
      cta: "Manage Courses",
      image: "/images/course-ai-commerce.jpg",
    },
    {
      title: "Student Management",
      desc: `${m.totalStudents ?? 0} registered students · ${m.totalEnrollments ?? m.activeEnrollments ?? 0} enrollments.`,
      href: "/admin/students/",
      cta: "Manage Students",
      image: "/images/hero-2.jpg",
    },
    {
      title: "Discounts & Offers",
      desc: `${m.activeDiscounts ?? 0} active coupons & landing page banners.`,
      href: "/admin/discounts/",
      cta: "Manage Discounts",
      image: "/images/domain-analytics.jpg",
    },
    {
      title: "Vendors & Referrals",
      desc: `${m.vendorReferrals ?? 0} tracked referrals · Student Reference IDs.`,
      href: "/admin/vendors/",
      cta: "Manage Vendors",
      image: "/images/hero-3.jpg",
    },
    {
      title: "Certificate Center",
      desc: `${m.activeCertificates ?? 0} issued credentials · Visual Designer & QR verify.`,
      href: "/admin/certificates/",
      cta: "Manage Certificates",
      image: "/images/course-investment-banking.jpg",
    },
  ];

  return (
    <AdminShell
      title="Admin Studio Overview"
      subtitle="Manage your educational platform, live website, courses, enrollments, discounts, and students from one workspace."
    >
      {() => (
        <div className="space-y-8">
          {/* Visual Welcome Banner */}
          <div className="relative rounded-[18px] overflow-hidden bg-[#10264A] text-white border border-[#17324D]">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 p-6 sm:p-8 space-y-3">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-[#C49A59]/50 text-[#C49A59] text-[11px] font-nav font-bold uppercase tracking-wider">
                  VLearnin Institutional Control
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold">
                  Welcome to VLearnin Admin Studio
                </h2>
                <p className="text-sm text-white/80 max-w-xl">
                  Manage your educational platform, live website pages, courses, student cohorts, discounts, vendors, and verified credentials from one workspace.
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <a
                    href="/admin/visual-editor/"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#C49A59] hover:bg-[#b58b4b] text-[#10264A] text-xs font-bold uppercase tracking-wider"
                  >
                    Open Live Visual Editor
                  </a>
                  <a
                    href="/admin/courses/"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-white/10 hover:bg-white/20 text-white text-xs font-semibold uppercase tracking-wider border border-white/20"
                  >
                    6-Step Course Builder
                  </a>
                </div>
              </div>
              <div className="hidden lg:block lg:col-span-5 relative h-56">
                <Image
                  src="/images/hero-2.jpg"
                  alt="VLearnin Bengaluru Academy"
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#10264A] via-[#10264A]/40 to-transparent" />
              </div>
            </div>
          </div>

          {/* Complete V3 KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
                <span>Courses</span>
                <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
              </div>
              <p className="text-2xl font-bold text-[#10264A] mt-2">
                {loading ? "—" : `${m.publishedCourses ?? 0} / ${m.totalCourses ?? 0}`}
              </p>
              <p className="text-[11px] text-[#526477] mt-1">
                {m.activeBatches ?? m.totalBatches ?? 0} active batches
              </p>
            </div>

            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                <span>Enrollments &amp; Trainees</span>
                <GraduationCap className="w-4 h-4 text-[#C49A59]" />
              </div>
              <p className="text-2xl font-bold text-[#10264A] mt-2">
                {loading ? "—" : m.totalEnrollments ?? m.activeEnrollments ?? 0}
              </p>
              <p className="text-[11px] text-[#526477] mt-1">
                {m.completedTrainees ?? 0} completed trainees
              </p>
            </div>

            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                <span>Revenue &amp; Offers</span>
                <TrendingUp className="w-4 h-4 text-[#15803D]" />
              </div>
              <p className="text-2xl font-bold text-[#10264A] mt-2">
                ₹{loading ? "—" : Number(m.totalRevenue ?? 0).toLocaleString("en-IN")}
              </p>
              <p className="text-[11px] text-[#526477] mt-1">
                {m.activeDiscounts ?? 0} discounts · {m.vendorReferrals ?? 0} referrals
              </p>
            </div>

            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                <span>Pending Enquiries</span>
                <Inbox className="w-4 h-4 text-[#B45309]" />
              </div>
              <p className="text-2xl font-bold text-[#10264A] mt-2">
                {loading ? "—" : m.pendingEnquiries ?? 0}
              </p>
              <p className="text-[11px] text-[#526477] mt-1">Awaiting follow-up</p>
            </div>

            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                <span>Certificates Issued</span>
                <Award className="w-4 h-4 text-[#15803D]" />
              </div>
              <p className="text-2xl font-bold text-[#10264A] mt-2">
                {loading ? "—" : m.activeCertificates ?? 0}
              </p>
              <p className="text-[11px] text-[#526477] mt-1">QR-verified credentials</p>
            </div>

            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                <span>Active Mentors</span>
                <UserCheck className="w-4 h-4 text-[#2463A6]" />
              </div>
              <p className="text-2xl font-bold text-[#10264A] mt-2">
                {loading ? "—" : m.totalMentors ?? 0}
              </p>
              <p className="text-[11px] text-[#526477] mt-1">Assigned to batches</p>
            </div>

            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                <span>Vendor Referrals</span>
                <CheckCircle2 className="w-4 h-4 text-[#C49A59]" />
              </div>
              <p className="text-2xl font-bold text-[#10264A] mt-2">
                {loading ? "—" : m.vendorReferrals ?? 0}
              </p>
              <p className="text-[11px] text-[#526477] mt-1">Tracked conversions</p>
            </div>
          </div>

          {/* Image-Supported Quick Action Studios */}
          <div className="space-y-3">
            <h3 className="text-sm font-nav font-bold uppercase tracking-wider text-[#526477]">
              Platform Workspaces
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {QUICK_STUDIOS.map((card) => (
                <div
                  key={card.title}
                  className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-hidden flex flex-col justify-between hover:border-[#2463A6]/60 transition-colors"
                >
                  <div>
                    <div className="relative aspect-[16/9] bg-[#F1F6FB]">
                      <Image src={card.image} alt={card.title} fill className="object-cover" />
                    </div>
                    <div className="p-5 space-y-1.5">
                      <h4 className="font-bold text-base text-[#10264A]">{card.title}</h4>
                      <p className="text-xs text-[#526477]">{card.desc}</p>
                    </div>
                  </div>
                  <div className="px-5 pb-5">
                    <a
                      href={card.href}
                      className="w-full py-2.5 rounded-[10px] bg-[#F1F6FB] hover:bg-[#17324D] text-[#10264A] hover:text-white text-xs font-semibold flex items-center justify-center transition-colors"
                    >
                      {card.cta} →
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Real Distribution Chart + Recent Audit */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#10264A] flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#2463A6]" />
                  <span>Course Enrollment Distribution</span>
                </h2>
                <a href="/admin/courses/" className="text-xs font-semibold text-[#2463A6] hover:underline">
                  View Courses →
                </a>
              </div>
              {popularity.length === 0 ? (
                <p className="text-sm text-[#526477] py-6">No enrollment data recorded yet.</p>
              ) : (
                <div className="space-y-3 pt-1">
                  {popularity.map((item) => {
                    const pct = Math.round((item.enrollments / maxEnrollments) * 100);
                    return (
                      <div key={item.courseId} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#10264A] truncate pr-4">
                            {item.title}
                          </span>
                          <span className="font-mono font-bold text-[#2463A6]">
                            {item.enrollments}
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-[#F1F6FB] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#2463A6] rounded-full"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E1E6EC] rounded-[16px] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E1E6EC]">
                <h2 className="text-base font-bold text-[#10264A]">Recent Audit Activity</h2>
              </div>
              <div className="divide-y divide-[#E1E6EC] max-h-80 overflow-y-auto">
                {(data?.recentActivity || []).map((log: any) => (
                  <div key={log.id} className="px-5 py-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#10264A]">{log.action}</span>
                      <AdminStatusBadge status={log.result || "SUCCESS"} />
                    </div>
                    <p className="text-[#526477]">
                      {log.entityType} {log.actorEmail ? `by ${log.actorEmail}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
