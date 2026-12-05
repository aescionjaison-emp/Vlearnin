"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { CheckCircle2, MessageSquareWarning, Send, Video, XCircle } from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";
import { COURSE_IMAGE_MAP, getApiUrl } from "@/lib/api";

export default function AdminApprovalsPage() {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [changeReason, setChangeReason] = useState("");
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    try {
      const res = await adminFetch<{ submissions: any[] }>("/admin/approvals");
      const list = (res.submissions || []).filter((s) => s.status !== "REJECTED");
      setSubmissions(list);
      if (!selectedId || !list.some((s) => s.id === selectedId)) {
        setSelectedId(list[0]?.id || "");
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = submissions.find((s) => s.id === selectedId) || null;

  const handleApprove = async (publishNow: boolean) => {
    if (!selected) return;
    await adminFetch(`/admin/approvals/${selected.id}/approve`, {
      method: "POST",
      body: JSON.stringify({ publishNow }),
    });
    setFeedback(publishNow ? "Course approved and published live!" : "Course approved.");
    await load();
  };

  const handleRequestChanges = async () => {
    if (!selected || !changeReason.trim()) return;
    await adminFetch(`/admin/approvals/${selected.id}/request-changes`, {
      method: "POST",
      body: JSON.stringify({ summary: changeReason, comment: changeReason }),
    });
    setChangeReason("");
    setFeedback("Requested changes and notified creator.");
    await load();
  };

  const handleReject = async () => {
    if (!selected) return;
    await adminFetch(`/admin/approvals/${selected.id}/reject`, {
      method: "POST",
      body: JSON.stringify({ summary: changeReason || "Does not meet academic standards" }),
    });
    setSelectedId("");
    setChangeReason("");
    setFeedback("Submission rejected and removed from the approval queue.");
    await load();
  };

  return (
    <AdminShell
      title="Course Approval Center"
      subtitle="Review creator-submitted courses, inspect lesson videos, request changes, or publish live."
    >
      {() => (
        <div className="space-y-6">
          {feedback && (
            <div className="p-3.5 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D] flex items-center justify-between">
              <span>{feedback}</span>
              <button type="button" onClick={() => setFeedback("")} className="underline cursor-pointer">
                Dismiss
              </button>
            </div>
          )}

          {submissions.length === 0 ? (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-12 text-center space-y-2">
              <p className="text-base font-bold text-[#10264A]">No Pending Course Submissions</p>
              <p className="text-xs text-[#526477]">
                When a Creator submits a course from Creator Studio, it will appear here with full video and curriculum preview.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 space-y-3">
                {submissions.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedId(sub.id)}
                    className={`w-full text-left rounded-[16px] border overflow-hidden cursor-pointer ${
                      sub.id === selectedId
                        ? "bg-[#F1F6FB] border-[#2463A6]"
                        : "bg-white border-[#E1E6EC]"
                    }`}
                  >
                    <div className="relative aspect-[16/9]">
                      <Image
                        src={
                          sub.course?.imageUrl ||
                          COURSE_IMAGE_MAP[sub.course?.slug] ||
                          "/images/course-ai-commerce.jpg"
                        }
                        alt={sub.course?.title || "Course"}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-sm text-[#10264A] truncate">
                          {sub.course?.title}
                        </h3>
                        <AdminStatusBadge status={sub.status} />
                      </div>
                      <p className="text-xs text-[#526477]">
                        By {sub.creator?.fullName} · v{sub.versionNumber}
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              {selected && (
                <div className="lg:col-span-8 bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E1E6EC]">
                    <div>
                      <h2 className="text-xl font-bold text-[#10264A]">{selected.course?.title}</h2>
                      <p className="text-xs text-[#526477]">
                        Submitted by {selected.creator?.fullName} ({selected.creator?.email}) ·{" "}
                        {selected.course?.durationHours || 30} Hours ·{" "}
                        {selected.course?.modules?.length || 0} Modules
                      </p>
                    </div>
                    <AdminStatusBadge status={selected.status} />
                  </div>

                  {/* Full Course Details & Media Preview */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 p-4 rounded-[14px] bg-[#FAF9F6] border border-[#E1E6EC]">
                    <div className="md:col-span-5 space-y-2">
                      <div className="relative aspect-[16/9] rounded-[12px] overflow-hidden border border-[#E1E6EC] bg-white">
                        <Image
                          src={
                            selected.course?.imageUrl ||
                            COURSE_IMAGE_MAP[selected.course?.slug] ||
                            "/images/course-ai-commerce.jpg"
                          }
                          alt={selected.course?.title || "Course Thumbnail"}
                          fill
                          className="object-cover"
                        />
                      </div>
                      {selected.course?.promoVideoUrl && (
                        <video
                          controls
                          className="w-full rounded-[10px] border border-[#E1E6EC] bg-black"
                          src={
                            selected.course.promoVideoUrl.startsWith("/api/")
                              ? getApiUrl(selected.course.promoVideoUrl.replace(/^\/api/, ""))
                              : selected.course.promoVideoUrl
                          }
                        />
                      )}
                    </div>
                    <div className="md:col-span-7 space-y-2.5 text-xs">
                      <div>
                        <p className="font-bold uppercase tracking-wider text-[10px] text-[#2463A6]">
                          Short Summary
                        </p>
                        <p className="text-[#10264A] mt-0.5">
                          {selected.course?.summary || "No summary provided."}
                        </p>
                      </div>
                      <div>
                        <p className="font-bold uppercase tracking-wider text-[10px] text-[#2463A6]">
                          Full Course Overview
                        </p>
                        <p className="text-[#526477] mt-0.5 leading-relaxed">
                          {selected.course?.overview || "No detailed overview provided."}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div className="p-2.5 rounded-lg bg-white border border-[#E1E6EC]">
                          <p className="text-[10px] text-[#718096] uppercase font-bold">Target Audience</p>
                          <p className="text-[#10264A] font-semibold mt-0.5">
                            {selected.course?.idealFor || "Undergraduate & PG Students"}
                          </p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white border border-[#E1E6EC]">
                          <p className="text-[10px] text-[#718096] uppercase font-bold">Duration</p>
                          <p className="text-[#10264A] font-semibold mt-0.5">
                            {selected.course?.durationLabel || `${selected.course?.durationHours || 30} Hours`}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Modules & Lessons Preview */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#526477]">
                      Curriculum &amp; Video Inspection
                    </h3>
                    {(selected.course?.modules || []).length === 0 ? (
                      <p className="text-xs text-[#526477] p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC]">
                        No modules added to this course yet.
                      </p>
                    ) : (
                      (selected.course?.modules || []).map((m: any) => (
                        <div key={m.id} className="border border-[#E1E6EC] rounded-[12px] overflow-hidden">
                          <div className="px-4 py-2.5 bg-[#FAF9F6] border-b border-[#E1E6EC] flex items-center justify-between text-xs font-bold text-[#10264A]">
                            <span>Module {m.moduleNumber}: {m.title}</span>
                            <span className="text-[#526477] font-normal">
                              {(m.lessons || []).length} lessons · {m.durationHours}h
                            </span>
                          </div>
                          <div className="divide-y divide-[#E1E6EC]">
                            {(m.lessons || []).length === 0 ? (
                              <p className="p-3.5 text-xs text-[#718096]">No lessons in this module yet.</p>
                            ) : (
                              (m.lessons || []).map((l: any) => (
                                <div key={l.id} className="p-4 space-y-2 text-xs">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 font-semibold text-[#10264A]">
                                      <Video className="w-3.5 h-3.5 text-[#2463A6]" />
                                      <span>{l.title}</span>
                                    </div>
                                    <span className="px-2 py-0.5 rounded bg-[#F1F6FB] text-[#2463A6] text-[10px] font-bold">
                                      {l.lessonType || "VIDEO"}
                                    </span>
                                  </div>
                                  {l.description && (
                                    <p className="text-[#526477]">{l.description}</p>
                                  )}
                                  {l.contentBody && (
                                    <div className="p-2.5 rounded-lg bg-[#FAF9F6] border border-[#E1E6EC] text-[#10264A]">
                                      {l.contentBody}
                                    </div>
                                  )}
                                  {l.videoUrl ? (
                                    <video
                                      controls
                                      poster={l.videoThumbnailUrl || selected.course?.imageUrl || "/images/course-ai-commerce.jpg"}
                                      className="w-full max-w-lg rounded-lg border border-[#E1E6EC] bg-black"
                                      src={
                                        l.videoUrl.startsWith("/api/")
                                          ? getApiUrl(l.videoUrl.replace(/^\/api/, ""))
                                          : l.videoUrl
                                      }
                                    />
                                  ) : (
                                    l.lessonType === "VIDEO" && (
                                      <p className="text-[11px] text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-3 py-1.5 rounded-lg inline-block">
                                        No video file or URL attached to this lesson.
                                      </p>
                                    )
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Decision Actions */}
                  <div className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] space-y-3">
                    <textarea
                      rows={2}
                      placeholder="Reviewer feedback / requested changes..."
                      value={changeReason}
                      onChange={(e) => setChangeReason(e.target.value)}
                      className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleApprove(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" /> Approve &amp; Publish Live
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApprove(false)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve Only
                      </button>
                      <button
                        type="button"
                        onClick={handleRequestChanges}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] text-xs font-semibold cursor-pointer"
                      >
                        <MessageSquareWarning className="w-3.5 h-3.5" /> Request Changes
                      </button>
                      <button
                        type="button"
                        onClick={handleReject}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] text-xs font-semibold cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
