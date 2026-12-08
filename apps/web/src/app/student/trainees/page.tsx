"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, Users } from "lucide-react";
import { StudentShell, StudentStatusBadge } from "@/components/student/StudentShell";
import { studentFetch } from "@/lib/student-auth";

export default function StudentTraineesPage() {
  const [trainees, setTrainees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentFetch<{ trainees: any[] }>("/student/trainees")
      .then((res) => setTrainees(res.trainees || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <StudentShell title="Trainee Lists" subtitle="View fellow trainees in your assigned batch, mentor details, and schedule.">
      {() => (
        <div className="space-y-6">
          <div className="p-4 rounded-[12px] bg-[#F1F6FB] border border-[#D8E2EE] flex items-center gap-2.5 text-xs text-[#10264A]">
            <ShieldCheck className="w-4 h-4 text-[#2463A6] shrink-0" />
            <span>Privacy Protected: Only batch-associated display names, student IDs, mentor, and schedule are shown. Private contact details are never shared.</span>
          </div>

          {loading ? (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-8 text-xs text-[#526477]">Loading batch trainees...</div>
          ) : trainees.length === 0 ? (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-10 text-center space-y-2">
              <Users className="w-8 h-8 text-[#2463A6] mx-auto" />
              <p className="text-sm font-bold text-[#10264A]">No Batch Trainees Listed Yet</p>
              <p className="text-xs text-[#526477]">Once you are assigned to an active batch, your cohort trainees will appear here.</p>
            </div>
          ) : (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9F6] border-b border-[#E1E6EC] text-[#526477] uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Trainee</th>
                    <th className="px-4 py-3">Course</th>
                    <th className="px-4 py-3">Batch</th>
                    <th className="px-4 py-3">Mentor</th>
                    <th className="px-4 py-3">Schedule</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E6EC]">
                  {trainees.map((t) => (
                    <tr key={t.id} className="hover:bg-[#FAF9F6]">
                      <td className="px-4 py-3 font-semibold text-[#10264A]">
                        {t.displayName}
                        <div className="text-[10px] font-mono text-[#526477]">{t.studentCode}</div>
                      </td>
                      <td className="px-4 py-3">{t.courseTitle}</td>
                      <td className="px-4 py-3 font-medium text-[#2463A6]">{t.batchName}</td>
                      <td className="px-4 py-3">{t.mentorName}</td>
                      <td className="px-4 py-3 text-[#526477]">{t.schedule}</td>
                      <td className="px-4 py-3"><StudentStatusBadge status={t.completionStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </StudentShell>
  );
}
