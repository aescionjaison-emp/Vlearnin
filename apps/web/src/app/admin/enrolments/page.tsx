"use client";

import React, { useEffect, useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";

export default function AdminEnrolmentsPage() {
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [form, setForm] = useState({ studentId: "", courseId: "", batchId: "", discountAmount: 0, paymentStatus: "VERIFIED" });
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    const [eRes, sRes, cRes, bRes] = await Promise.all([
      adminFetch<{ enrollments: any[] }>("/admin/v3/enrollments"),
      adminFetch<{ students: any[] }>("/admin/students"),
      adminFetch<{ courses: any[] }>("/admin/courses"),
      adminFetch<{ batches: any[] }>("/admin/v3/batches"),
    ]);
    setEnrollments(eRes.enrollments || []);
    setStudents(sRes.students || []);
    setCourses(cRes.courses || []);
    setBatches(bRes.batches || []);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentId || !form.courseId) return;
    await adminFetch("/admin/v3/enrollments", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setFeedback("Enrollment created.");
    await load();
  };

  const handleUpdate = async (id: string, patch: any) => {
    await adminFetch(`/admin/v3/enrollments/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    setFeedback("Enrollment updated.");
    await load();
  };

  const handleDelete = async (id: string) => {
    await adminFetch(`/admin/v3/enrollments/${id}`, { method: "DELETE" });
    setFeedback("Enrollment removed.");
    await load();
  };

  const exportCsv = () => {
    const rows = [
      ["Student", "Student Code", "Course", "Original Fee", "Discount", "Final Fee", "Payment Status", "Status"],
      ...enrollments.map((e) => [
        e.student?.fullName || "",
        e.student?.studentCode || "",
        e.course?.title || "",
        String(e.originalFee ?? 5000),
        String(e.discountAmount ?? 0),
        String(e.finalFee ?? 5000),
        e.paymentStatus || "VERIFIED",
        e.status || "ACTIVE",
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "vlearnin-enrollments.csv";
    a.click();
  };

  return (
    <AdminShell title="Enrolment Management" subtitle="Manage enrollments, batch assignments, individual discounts, and fee/payment verification.">
      {() => (
        <div className="space-y-6">
          {feedback && (
            <div className="p-3 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
              {feedback}
            </div>
          )}

          <form onSubmit={handleCreate} className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2463A6]">Manual Student Enrollment</p>
              <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8E2EE] text-xs font-semibold text-[#10264A] cursor-pointer">
                <Download className="w-3.5 h-3.5" /> Export CSV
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
                <option value="">Assign Batch</option>
                {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <input type="number" placeholder="Individual Discount (₹)" value={form.discountAmount} onChange={(e) => setForm({ ...form, discountAmount: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#17324D] text-white text-xs font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5 text-[#C49A59]" /> Enroll Student
              </button>
            </div>
          </form>

          <div className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] border-b border-[#E1E6EC] text-[#526477] uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Course &amp; Batch</th>
                  <th className="px-4 py-3">Original Fee</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Final Fee</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E6EC]">
                {enrollments.map((e) => (
                  <tr key={e.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3 font-semibold text-[#10264A]">
                      {e.student?.fullName || "Student"}
                      <div className="text-[10px] text-[#526477] font-mono">{e.student?.studentCode}</div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#10264A]">{e.course?.title}</p>
                      <p className="text-[10px] text-[#526477]">{e.batch?.name || "Unassigned"}</p>
                    </td>
                    <td className="px-4 py-3">₹{Number(e.originalFee ?? 5000).toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3 text-[#15803D]">
                      -₹{Number(e.discountAmount ?? 0).toLocaleString("en-IN")}
                      {e.discountCode ? ` (${e.discountCode})` : ""}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#10264A]">₹{Number(e.finalFee ?? 5000).toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3">
                      <select value={e.paymentStatus || "VERIFIED"} onChange={(ev) => handleUpdate(e.id, { paymentStatus: ev.target.value })} className="px-2 py-1 rounded border border-[#D8E2EE] text-[11px] bg-white">
                        <option value="FREE">FREE</option>
                        <option value="PENDING">PENDING</option>
                        <option value="VERIFIED">VERIFIED</option>
                      </select>
                    </td>
                    <td className="px-4 py-3"><AdminStatusBadge status={e.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => handleDelete(e.id)} className="p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
