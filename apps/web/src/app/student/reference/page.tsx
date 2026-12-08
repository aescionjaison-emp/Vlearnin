"use client";

import React, { useState } from "react";
import { CheckCircle2, Copy, Hash } from "lucide-react";
import { StudentShell } from "@/components/student/StudentShell";

export default function StudentReferencePage() {
  const [copied, setCopied] = useState(false);

  return (
    <StudentShell title="My Reference ID" subtitle="Your official VLearnin Student ID and Reference ID for enrollment and partner tracking.">
      {({ student }) => {
        const refId = (student as any).referenceId || `VL-REF-${student.studentCode?.slice(-4) || "0001"}`;
        return (
          <div className="max-w-2xl space-y-5">
            <div className="bg-[#10264A] text-white rounded-[18px] p-8 space-y-5 border border-[#17324D]">
              <div className="flex items-center gap-2 text-[#C49A59] text-xs font-bold uppercase tracking-wider">
                <Hash className="w-4 h-4" />
                <span>Verified Student Reference Identity</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-[12px] bg-white/10 border border-white/15">
                  <p className="text-[11px] text-white/70 uppercase font-semibold">Student ID</p>
                  <p className="text-lg font-mono font-bold mt-1">{student.studentCode}</p>
                </div>
                <div className="p-4 rounded-[12px] bg-white/10 border border-[#C49A59]/50">
                  <p className="text-[11px] text-[#C49A59] uppercase font-semibold">Student Reference ID</p>
                  <p className="text-lg font-mono font-bold mt-1">{refId}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(refId);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#C49A59] text-[#10264A] text-xs font-bold cursor-pointer"
              >
                {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? "Copied Reference ID!" : "Copy Reference ID"}</span>
              </button>
            </div>

            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 text-xs text-[#526477] space-y-2">
              <p className="font-bold text-[#10264A]">How your Reference ID is used</p>
              <p>
                Share your <strong className="text-[#10264A]">{refId}</strong> with an authorized VLearnin academic partner or campus coordinator for enrollment tracking. Your login credentials and private personal data are never shared.
              </p>
            </div>
          </div>
        );
      }}
    </StudentShell>
  );
}
