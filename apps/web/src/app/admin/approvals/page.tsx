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
      const list = res.submissions || [];
      setSubmissions(list);
      if (!selectedId && list[0]?.id) setSelectedId(list[0].id);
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
    setFeedback("Submission rejected.");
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
                        Submitted by {selected.creator?.fullName} ({selected.creator?.email})
                      </p>
                    </div>
                    <AdminStatusBadge status={selected.status} />
                  </div>

                  {/* Modules & Lessons Preview */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#526477]">
                      Curriculum &amp; Video Inspection
                    </h3>
                    {(selected.course?.modules || []).map((m: any) => (
                      <div key={m.id} className="border border-[#E1E6EC] rounded-[12px] overflow-hidden">
                        <div className="px-4 py-2.5 bg-[#FAF9F6] border-b border-[#E1E6EC] text-xs font-bold text-[#10264A]">
                          Module {m.moduleNumber}: {m.title}
                        </div>
                        <div className="divide-y divide-[#E1E6EC]">
                          {(m.lessons || []).map((l: any) => (
                            <div key={l.id} className="p-3.5 space-y-2 text-xs">
                              <div className="flex items-center gap-2 font-semibold text-[#10264A]">
                                <Video className="w-3.5 h-3.5 text-[#2463A6]" />
                                <span>{l.title}</span>
                              </div>
                              {l.videoUrl && (
                                <video
                                  controls
                                  className="w-full max-w-md rounded-lg border border-[#E1E6EC]"
                                  src={
                                    l.videoUrl.startsWith("/api/")
                                      ? getApiUrl(l.videoUrl.replace(/^\/api/, ""))
                                      : l.videoUrl
                                  }
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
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
