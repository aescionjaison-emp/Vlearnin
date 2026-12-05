"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { BookOpen, CheckCircle2, Clock, FileEdit, PlusCircle, Send, Users, Video } from "lucide-react";
import { CreatorShell, CreatorStatusBadge } from "@/components/creator/CreatorShell";
import { COURSE_IMAGE_MAP } from "@/lib/api";

export default function CreatorDashboardPage() {
  return (
    <CreatorShell
      title="Creator Studio Overview"
      subtitle="Design structured courses, upload lesson videos, and track academic board approvals."
    >
      {({ creator, data }) => {
        const s = data.stats || {};
        const drafts: any[] = data.drafts || [];
        const submissions: any[] = data.submissions || [];

        return (
          <div className="space-y-8">
            {/* Visual Welcome Banner */}
            <div className="relative rounded-[18px] overflow-hidden bg-[#10264A] text-white border border-[#17324D]">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
                <div className="lg:col-span-7 p-6 sm:p-8 space-y-3">
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-[#C49A59]/50 text-[#C49A59] text-[11px] font-nav font-bold uppercase tracking-wider">
                    {creator.designation}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold">
                    Welcome back, {creator.fullName}
                  </h2>
                  <p className="text-sm text-white/80 max-w-xl">
                    Build high-impact practical modules, upload lesson videos, and collaborate with the VLearnin Academic Board.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <Link
                      href="/creator/courses"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#C49A59] hover:bg-[#b58b4b] text-[#10264A] text-xs font-bold uppercase tracking-wider"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Create / Edit Course</span>
                    </Link>
                    <Link
                      href="/creator/submissions"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-white/10 hover:bg-white/20 text-white text-xs font-semibold uppercase tracking-wider border border-white/20"
                    >
                      <Send className="w-4 h-4 text-[#C49A59]" />
                      <span>View Submissions</span>
                    </Link>
                  </div>
                </div>
                <div className="hidden lg:block lg:col-span-5 relative h-56">
                  <Image
                    src={creator.photoUrl || "/images/domain-analytics.jpg"}
                    alt={creator.fullName}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#10264A] via-[#10264A]/40 to-transparent" />
                </div>
              </div>
            </div>

            {/* Real Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                  <span>My Courses</span>
                  <BookOpen className="w-4 h-4 text-[#2463A6]" />
                </div>
                <p className="text-2xl font-bold text-[#10264A] mt-2">{s.myCourses ?? 0}</p>
                <p className="text-[11px] text-[#526477] mt-1">{s.draftCourses ?? 0} drafts</p>
              </div>
              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                  <span>Pending Approval</span>
                  <Clock className="w-4 h-4 text-[#1D4ED8]" />
                </div>
                <p className="text-2xl font-bold text-[#10264A] mt-2">{s.pendingApproval ?? 0}</p>
                <p className="text-[11px] text-[#B45309] mt-1">{s.changesRequested ?? 0} changes requested</p>
              </div>
              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                  <span>Published Courses</span>
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                </div>
                <p className="text-2xl font-bold text-[#10264A] mt-2">{s.publishedCourses ?? 0}</p>
                <p className="text-[11px] text-[#526477] mt-1">{s.approvedCourses ?? 0} approved</p>
              </div>
              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#526477]">
                  <span>Lessons &amp; Students</span>
                  <Video className="w-4 h-4 text-[#C49A59]" />
                </div>
                <p className="text-2xl font-bold text-[#10264A] mt-2">{s.totalLessons ?? 0}</p>
                <p className="text-[11px] text-[#526477] mt-1 flex items-center gap-1">
                  <Users className="w-3 h-3" /> {s.enrolledStudents ?? 0} enrolled
                </p>
              </div>
            </div>

            {/* Continue Creating */}
            <div className="space-y-3">
              <h3 className="text-sm font-nav font-bold uppercase tracking-wider text-[#526477]">
                Continue Creating ({drafts.length} Unfinished Drafts)
              </h3>
              {drafts.length === 0 ? (
                <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-8 text-center space-y-3">
                  <p className="text-sm text-[#526477]">No unfinished drafts right now.</p>
                  <Link
                    href="/creator/courses"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold"
                  >
                    <PlusCircle className="w-4 h-4 text-[#C49A59]" />
                    <span>Start a New Course</span>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {drafts.map((c) => (
                    <div
                      key={c.id}
                      className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative aspect-[16/9] bg-[#F1F6FB]">
                          <Image
                            src={c.imageUrl || COURSE_IMAGE_MAP[c.slug] || "/images/course-ai-commerce.jpg"}
                            alt={c.title}
                            fill
                            className="object-cover"
                          />
                          <div className="absolute top-3 right-3">
                            <CreatorStatusBadge status={c.approvalStatus} />
                          </div>
                        </div>
                        <div className="p-5 space-y-1.5">
                          <h4 className="font-bold text-base text-[#10264A] line-clamp-1">{c.title}</h4>
                          <p className="text-xs text-[#526477]">
                            {c.modules?.length || 0} modules · {c.durationHours} hours
                          </p>
                        </div>
                      </div>
                      <div className="px-5 pb-5">
                        <Link
                          href="/creator/courses"
                          className="w-full py-2.5 rounded-[10px] bg-[#F1F6FB] hover:bg-[#2463A6] text-[#10264A] hover:text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                        >
                          <FileEdit className="w-4 h-4" />
                          <span>Continue Editing</span>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Submissions */}
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E1E6EC] flex items-center justify-between">
                <h3 className="text-base font-bold text-[#10264A]">Recent Course Submissions</h3>
                <Link href="/creator/submissions" className="text-xs font-semibold text-[#2463A6] hover:underline">
                  Manage Submissions →
                </Link>
              </div>
              {submissions.length === 0 ? (
                <p className="p-6 text-sm text-[#526477]">
                  Courses you submit for Academic Board approval will appear here with review feedback.
                </p>
              ) : (
                <div className="divide-y divide-[#E1E6EC]">
                  {submissions.slice(0, 5).map((sub) => (
                    <div key={sub.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-sm text-[#10264A]">{sub.course?.title}</span>
                          <CreatorStatusBadge status={sub.status} />
                        </div>
                        <p className="text-xs text-[#526477] mt-1">
                          Version v{sub.versionNumber} · Submitted {new Date(sub.submittedAt).toLocaleDateString("en-IN")}
                        </p>
                        {sub.adminSummary && (
                          <p className="text-xs text-[#B45309] mt-1 font-medium">
                            Feedback: {sub.adminSummary}
                          </p>
                        )}
                      </div>
                      <Link href="/creator/submissions" className="text-xs font-semibold text-[#2463A6] hover:underline">
                        Open Review →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      }}
    </CreatorShell>
  );
}
