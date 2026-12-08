"use client";

import React, { useEffect, useState } from "react";
import { MessageSquare, Send } from "lucide-react";
import { StudentShell, StudentStatusBadge } from "@/components/student/StudentShell";
import { studentFetch } from "@/lib/student-auth";
import { fetchCourses } from "@/lib/api";

export default function StudentEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [form, setForm] = useState({ courseId: "", subject: "", message: "" });
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    const [eRes, cList] = await Promise.all([
      studentFetch<{ enquiries: any[] }>("/student/enquiries"),
      fetchCourses().catch(() => []),
    ]);
    setEnquiries(eRes.enquiries || []);
    setCourses(cList as any[]);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.message.trim()) return;
    await studentFetch("/student/enquiries", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setForm({ courseId: "", subject: "", message: "" });
    setFeedback("Your enquiry has been submitted to VLearnin Admin.");
    await load();
  };

  return (
    <StudentShell title="My Enquiries" subtitle="Submit course questions and track Admin responses.">
      {() => (
        <div className="space-y-6">
          {feedback && (
            <div className="p-3 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
              {feedback}
            </div>
          )}

          <form onSubmit={handleSubmit} className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#2463A6] flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4" />
              <span>Submit New Course Enquiry</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white">
                <option value="">General Enquiry (Optional Course)</option>
                {courses.map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}
              </select>
              <input required placeholder="Enquiry Subject *" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
            </div>
            <textarea required rows={3} placeholder="Write your question for our academic team..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer">
              <Send className="w-3.5 h-3.5 text-[#C49A59]" />
              <span>Submit Enquiry</span>
            </button>
          </form>

          <div className="space-y-3">
            {enquiries.length === 0 ? (
              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-8 text-center text-xs text-[#526477]">
                No enquiries submitted yet.
              </div>
            ) : enquiries.map((enq) => (
              <div key={enq.id} className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-[#10264A]">{enq.subject}</h3>
                  <StudentStatusBadge status={enq.status} />
                </div>
                <p className="text-xs text-[#526477]">{enq.message}</p>
                {enq.adminResponse && (
                  <div className="p-3 rounded-lg bg-[#F1F6FB] border border-[#D8E2EE] text-xs text-[#10264A]">
                    <strong className="text-[#2463A6]">Admin Response:</strong> {enq.adminResponse}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </StudentShell>
  );
}
