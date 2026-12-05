"use client";

import React, { useState } from "react";
import { CreatorShell, CreatorStatusBadge } from "@/components/creator/CreatorShell";
import { creatorFetch } from "@/lib/creator-auth";

export default function CreatorSubmissionsPage() {
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  return (
    <CreatorShell
      title="Submissions & Admin Feedback"
      subtitle="Track approval status, read targeted Academic Board feedback, and reply after updating."
    >
      {({ data, reload }) => {
        const submissions: any[] = data.submissions || [];

        const sendReply = async (fbId: string) => {
          const reply = replyMap[fbId];
          if (!reply?.trim()) return;
          await creatorFetch(`/creator/feedback/${fbId}/reply`, {
            method: "POST",
            body: JSON.stringify({ reply }),
          });
          setMessage("Reply sent and feedback marked addressed.");
          await reload();
        };

        return (
          <div className="space-y-5">
            {message && (
              <div className="p-3 rounded-[10px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
                {message}
              </div>
            )}

            {submissions.length === 0 ? (
              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-10 text-center text-sm text-[#526477]">
                No course submissions yet. Submit a course from the Course Studio to track reviews here.
              </div>
            ) : (
              submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E1E6EC]">
                    <div>
                      <h3 className="text-base font-bold text-[#10264A]">{sub.course?.title}</h3>
                      <p className="text-xs text-[#526477]">
                        Version v{sub.versionNumber} · Submitted{" "}
                        {new Date(sub.submittedAt).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <CreatorStatusBadge status={sub.status} />
                  </div>

                  {sub.adminSummary && (
                    <div className="p-3.5 rounded-[10px] bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#B45309]">
                      <strong>Reviewer Summary:</strong> {sub.adminSummary}
                    </div>
                  )}

                  {(sub.feedbackItems || []).map((fb: any) => (
                    <div
                      key={fb.id}
                      className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#10264A]">{fb.targetType} Feedback</span>
                        <CreatorStatusBadge status={fb.isResolved ? "APPROVED" : fb.severity} />
                      </div>
                      <p className="text-[#526477]">{fb.comment}</p>
                      {fb.creatorReply ? (
                        <p className="text-[#15803D] font-medium">
                          Your reply: {fb.creatorReply}
                        </p>
                      ) : (
                        <div className="flex gap-2 pt-1">
                          <input
                            placeholder="Reply to reviewer..."
                            value={replyMap[fb.id] || ""}
                            onChange={(e) =>
                              setReplyMap((prev) => ({ ...prev, [fb.id]: e.target.value }))
                            }
                            className="flex-1 px-3 py-1.5 rounded-lg border border-[#D8E2EE] bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => sendReply(fb.id)}
                            className="px-3.5 py-1.5 rounded-lg bg-[#17324D] text-white font-semibold cursor-pointer"
                          >
                            Reply
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
        );
      }}
    </CreatorShell>
  );
}
