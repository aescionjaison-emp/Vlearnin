"use client";

import React, { useState } from "react";
import { Lock } from "lucide-react";
import { StudentShell } from "@/components/student/StudentShell";
import { studentFetch } from "@/lib/student-auth";

export default function StudentSettingsPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const res = await studentFetch<{ message: string }>("/student/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setMessage(res.message);
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <StudentShell
      title="Account Settings"
      subtitle="Manage your password and student portal security preferences."
    >
      {() => (
        <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 sm:p-8 max-w-xl space-y-5">
          <div className="flex items-center gap-2.5 pb-4 border-b border-[#E1E6EC]">
            <Lock className="w-5 h-5 text-[#2463A6]" />
            <h2 className="text-base font-bold text-[#10264A]">Change Password</h2>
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

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#10264A] mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#10264A] mb-1">
                New Password (min 8 characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-[12px] bg-[#17324D] hover:bg-[#10264A] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              {saving ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      )}
    </StudentShell>
  );
}
