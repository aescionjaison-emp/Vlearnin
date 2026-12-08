"use client";

import React, { useEffect, useState } from "react";
import { Download, Plus } from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";

export default function AdminTraineesPage() {
  const [trainees, setTrainees] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [form, setForm] = useState({ studentId: "", courseId: "", batchId: "", attendancePercent: 100, completionStatus: "IN_PROGRESS" });
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    const [tRes, sRes, cRes, bRes] = await Promise.all([
      adminFetch<{ trainees: any[] }>("/admin/v3/trainees"),
      adminFetch<{ students: any[] }>("/admin/students"),
      adminFetch<{ courses: any[] }>("/admin/courses"),
      adminFetch<{ batches: any[] }>("/admin/v3/batches"),
    ]);
    setTrainees(tRes.trainees || []);
    setStudents(sRes.students || []);
    setCourses(cRes.courses || []);
    setBatches(bRes.batches || []);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentId || !form.courseId) return;
    await adminFetch("/admin/v3/trainees", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setFeedback("Trainee record saved.");
    await load();
  };

  const handleUpdate = async (id: string, patch: any) => {
    await adminFetch(`/admin/v3/trainees/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    setFeedback("Trainee status updated.");
    await load();
  };

  const exportCsv = () => {
    const rows = [
      ["Student Name", "Student Code", "Reference ID", "Course", "Batch", "Attendance %", "Status"],
      ...trainees.map((t) => [t.studentName, t.studentCode, t.referenceId, t.courseTitle, t.batchName, String(t.attendancePercent), t.completionStatus]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "vlearnin-trainees.csv";
    a.click();
  };

  return (
    <AdminShell title="Trainee Management" subtitle="Link student accounts to batches, manage attendance, and track completion status.">
      {() => (
        <div className="space-y-6">
          {feedback && (
            <div className="p-3 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
              {feedback}
            </div>
          )}

          <form onSubmit={handleSave} className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2463A6]">Assign / Update Trainee</p>
              <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8E2EE] text-xs font-semibold text-[#10264A] cursor-pointer">
                <Download className="w-3.5 h-3.5" /> Export Trainees
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              <select required value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white">
                <option value="">Select Student *</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.studentCode})</option>)}
              </select>
              <select required value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white">
                <option value="">Select Course *</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
              <select value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white">
                <option value="">Select Batch</option>
                {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <input type="number" min={0} max={100} placeholder="Attendance %" value={form.attendancePercent} onChange={(e) => setForm({ ...form, attendancePercent: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#17324D] text-white text-xs font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5 text-[#C49A59]" /> Save Trainee
              </button>
            </div>
          </form>

          <div className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] border-b border-[#E1E6EC] text-[#526477] uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-3">Trainee</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Batch</th>
                  <th className="px-4 py-3">Attendance</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E6EC]">
                {trainees.map((t) => (
                  <tr key={t.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3 font-semibold text-[#10264A]">
                      {t.studentName}
                      <div className="text-[10px] text-[#526477] font-mono">{t.studentCode} · {t.referenceId}</div>
                    </td>
                    <td className="px-4 py-3">{t.courseTitle}</td>
                    <td className="px-4 py-3">{t.batchName}</td>
                    <td className="px-4 py-3">
                      <input type="number" min={0} max={100} value={t.attendancePercent} onChange={(e) => handleUpdate(t.id, { attendancePercent: Number(e.target.value) })} className="w-16 px-2 py-1 rounded border border-[#D8E2EE] text-xs" />%
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <AdminStatusBadge status={t.completionStatus} />
                        <select value={t.completionStatus} onChange={(e) => handleUpdate(t.id, { completionStatus: e.target.value })} className="px-2 py-1 rounded border border-[#D8E2EE] text-[11px] bg-white">
                          <option value="IN_PROGRESS">IN PROGRESS</option>
                          <option value="COMPLETED">COMPLETED</option>
                          <option value="DROPPED">DROPPED</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
