"use client";

import React, { useState } from "react";
import { CheckCircle2, Save } from "lucide-react";
import { StudentShell, StudentStatusBadge } from "@/components/student/StudentShell";
import { studentFetch, StudentProfile } from "@/lib/student-auth";

function ProfileForm({
  student,
  refreshStudent,
}: {
  student: StudentProfile;
  refreshStudent: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    fullName: student.fullName || "",
    displayName: student.displayName || "",
    phone: student.phone || "",
    city: student.city || "",
    college: student.collegeName || "",
    degree: student.qualification || "",
    preferredMode: student.preferredMode || "Classroom (Rajajinagar)",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      await studentFetch("/student/profile", {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      await refreshStudent();
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 sm:p-8 max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E1E6EC]">
        <div>
          <h2 className="text-lg font-bold text-[#10264A]">{student.fullName}</h2>
          <p className="text-xs text-[#526477] mt-0.5">
            {student.email} · Code: <span className="font-mono font-semibold">{student.studentCode}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StudentStatusBadge status={student.accountStatus} />
          {student.emailVerified && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
              <CheckCircle2 className="w-3 h-3" />
              Verified Email
            </span>
          )}
        </div>
      </div>

      {message && (
        <div className="p-3 rounded-[10px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#B91C1C]">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#10264A] mb-1">Full Name</label>
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#10264A] mb-1">Display Name</label>
            <input
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#10264A] mb-1">Phone Number</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#10264A] mb-1">City</label>
            <input
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#10264A] mb-1">College / Institution</label>
            <input
              value={form.college}
              onChange={(e) => setForm({ ...form, college: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#10264A] mb-1">Qualification / Degree</label>
            <input
              value={form.degree}
              onChange={(e) => setForm({ ...form, degree: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#10264A] mb-1">Preferred Learning Mode</label>
          <select
            value={form.preferredMode}
            onChange={(e) => setForm({ ...form, preferredMode: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm bg-white"
          >
            <option value="Classroom (Rajajinagar)">Classroom (Rajajinagar)</option>
            <option value="Hybrid (Classroom + Live Online)">Hybrid (Classroom + Live Online)</option>
            <option value="Live Online">Live Online</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#17324D] hover:bg-[#10264A] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          <Save className="w-4 h-4 text-[#C49A59]" />
          <span>{saving ? "Saving..." : "Save Profile"}</span>
        </button>
      </form>
    </div>
  );
}

export default function StudentProfilePage() {
  return (
    <StudentShell
      title="My Profile"
      subtitle="Keep your academic details and contact information up to date for certificates."
    >
      {({ student, refreshStudent }) => (
        <ProfileForm student={student} refreshStudent={refreshStudent} />
      )}
    </StudentShell>
  );
}
