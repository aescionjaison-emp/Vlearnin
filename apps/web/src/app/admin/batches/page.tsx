"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";

const BATCH_STATUSES = ["UPCOMING", "ACTIVE", "COMPLETED", "CANCELLED"];

export default function AdminBatchesPage() {
  const [batches, setBatches] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [mentors, setMentors] = useState<any[]>([]);
  const [form, setForm] = useState({
    name: "",
    courseId: "",
    mentorId: "",
    schedule: "Sat & Sun · 10 AM - 1 PM",
    capacity: 25,
    startDate: "",
    expectedEndDate: "",
    status: "UPCOMING",
  });
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    const [bRes, cRes, mRes] = await Promise.all([
      adminFetch<{ batches: any[] }>("/admin/v3/batches"),
      adminFetch<{ courses: any[] }>("/admin/courses"),
      adminFetch<{ mentors: any[] }>("/admin/mentors"),
    ]);
    setBatches(bRes.batches || []);
    setCourses(cRes.courses || []);
    setMentors(mRes.mentors || []);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    await adminFetch("/admin/v3/batches", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setForm({ ...form, name: "" });
    setFeedback("Batch created.");
    await load();
  };

  const handleUpdate = async (id: string, patch: any) => {
    await adminFetch(`/admin/v3/batches/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    setFeedback("Batch updated.");
    await load();
  };

  const handleDelete = async (id: string) => {
    await adminFetch(`/admin/v3/batches/${id}`, { method: "DELETE" });
    setFeedback("Batch removed.");
    await load();
  };

  return (
    <AdminShell title="Batch Management" subtitle="Create batches, assign courses and mentors/trainers, set schedules, and monitor capacity.">
      {() => (
        <div className="space-y-6">
          {feedback && (
            <div className="p-3 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
              {feedback}
            </div>
          )}

          <form onSubmit={handleCreate} className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#2463A6]">Create New Cohort Batch</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <input required placeholder="Batch Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              <select value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white">
                <option value="">Select Course</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
              <select value={form.mentorId} onChange={(e) => setForm({ ...form, mentorId: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white">
                <option value="">Assign Trainer / Mentor</option>
                {mentors.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
              </select>
              <input placeholder="Schedule" value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              <input type="number" placeholder="Capacity" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#17324D] text-white text-xs font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5 text-[#C49A59]" /> Create Batch
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {batches.map((b) => (
              <div key={b.id} className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-mono font-bold text-[#2463A6]">{b.batchCode}</p>
                    <h3 className="font-bold text-sm text-[#10264A]">{b.name}</h3>
                  </div>
                  <AdminStatusBadge status={b.status} />
                </div>
                <p className="text-xs text-[#526477]">{b.course?.title || "General Programme"}</p>
                <p className="text-xs text-[#526477]">Mentor: <strong className="text-[#10264A]">{b.mentor?.fullName || "Unassigned"}</strong></p>
                <p className="text-xs text-[#526477]">Schedule: {b.schedule}</p>
                <p className="text-xs text-[#526477]">Capacity: {b.enrolledCount || 0} / {b.capacity || 25}</p>
                <div className="pt-2 border-t border-[#E1E6EC] flex items-center justify-between gap-2">
                  <select value={b.status} onChange={(e) => handleUpdate(b.id, { status: e.target.value })} className="px-2.5 py-1.5 rounded-lg border border-[#D8E2EE] text-xs bg-white">
                    {BATCH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button type="button" onClick={() => handleDelete(b.id)} className="p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
