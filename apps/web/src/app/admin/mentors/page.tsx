"use client";

import React, { useEffect, useState } from "react";
import { Plus, UserCheck } from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";

export default function AdminMentorsPage() {
  const [mentors, setMentors] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    designation: "",
    specialization: "",
    bio: "",
  });
  const [assignTarget, setAssignTarget] = useState<{ mentorId: string; courseId: string } | null>(null);
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    try {
      const [mRes, cRes] = await Promise.all([
        adminFetch<{ mentors: any[] }>("/admin/mentors"),
        adminFetch<{ courses: any[] }>("/admin/courses-full"),
      ]);
      setMentors(mRes.mentors || []);
      setCourses(cRes.courses || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminFetch("/admin/mentors", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setShowAdd(false);
      setForm({ fullName: "", email: "", phone: "", designation: "", specialization: "", bio: "" });
      setFeedback("Mentor added successfully.");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not add mentor");
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTarget?.mentorId || !assignTarget.courseId) return;
    await adminFetch(`/admin/mentors/${assignTarget.mentorId}/assign-course`, {
      method: "POST",
      body: JSON.stringify({ courseId: assignTarget.courseId }),
    });
    setAssignTarget(null);
    setFeedback("Mentor assigned to course.");
    await load();
  };

  return (
    <AdminShell
      title="Mentors & Faculty"
      subtitle="Manage industry mentors, specializations, and course assignments."
    >
      {() => (
        <div className="space-y-6">
          {feedback && (
            <div className="p-3.5 rounded-[12px] bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-semibold text-[#1D4ED8] flex items-center justify-between">
              <span>{feedback}</span>
              <button type="button" onClick={() => setFeedback("")} className="underline cursor-pointer">
                Dismiss
              </button>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#C49A59]" />
              <span>Add Mentor</span>
            </button>
          </div>

          {showAdd && (
            <form
              onSubmit={handleCreate}
              className="bg-white border border-[#2463A6]/40 rounded-[16px] p-6 space-y-4"
            >
              <h3 className="text-sm font-bold text-[#10264A]">Add Industry Mentor</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  required
                  placeholder="Full Name *"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  type="email"
                  required
                  placeholder="Email Address *"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  placeholder="Phone"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  required
                  placeholder="Designation *"
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  required
                  placeholder="Specialization *"
                  value={form.specialization}
                  onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm sm:col-span-2"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Short Bio"
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[10px] bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Mentor
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {assignTarget && (
            <form
              onSubmit={handleAssign}
              className="bg-white border border-[#C49A59] rounded-[16px] p-5 flex flex-wrap items-center gap-3"
            >
              <span className="text-xs font-bold text-[#10264A]">Assign Mentor to Course:</span>
              <select
                required
                value={assignTarget.courseId}
                onChange={(e) => setAssignTarget({ ...assignTarget, courseId: e.target.value })}
                className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
              >
                Assign
              </button>
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="px-3 py-2 text-xs text-[#526477] cursor-pointer"
              >
                Cancel
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mentors.map((m) => (
              <div
                key={m.id}
                className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#10264A]">{m.fullName}</h3>
                    <p className="text-xs font-semibold text-[#2463A6]">{m.designation}</p>
                    <p className="text-xs text-[#526477] mt-0.5">
                      {m.email} · {m.mentorCode}
                    </p>
                  </div>
                  <AdminStatusBadge status={m.status} />
                </div>
                <p className="text-xs text-[#526477]">{m.specialization}</p>
                {m.bio && <p className="text-xs text-[#718096]">{m.bio}</p>}
                <div className="pt-2 border-t border-[#E1E6EC] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[#526477]">
                    {(m.assignments || []).length} assigned courses · {m._count?.batches || 0} batches
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setAssignTarget({
                        mentorId: m.id,
                        courseId: courses[0]?.id || "",
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D8E2EE] text-xs font-semibold text-[#2463A6] hover:bg-[#F1F6FB] cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Assign Course</span>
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
