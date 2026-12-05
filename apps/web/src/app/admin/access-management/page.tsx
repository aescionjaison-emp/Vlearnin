"use client";

import React, { useEffect, useState } from "react";
import { Plus, Shield } from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";

const ROLES = [
  "SUPER_ADMIN",
  "ADMIN",
  "COURSE_MANAGER",
  "STUDENT_MANAGER",
  "CONTENT_EDITOR",
  "CERTIFICATE_MANAGER",
  "BACKUP_MANAGER",
];

export default function AdminAccessManagementPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "COURSE_MANAGER" });
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    try {
      const res = await adminFetch<{ users: any[] }>("/admin/access/users");
      setUsers(res.users || []);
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
      await adminFetch("/admin/access/users", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setShowAdd(false);
      setForm({ name: "", email: "", role: "COURSE_MANAGER" });
      setFeedback("Administrator invited and authorized for OTP sign-in.");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not add administrator");
    }
  };

  const toggleActive = async (u: any) => {
    const next = !u.isActive;
    await adminFetch(`/admin/access/users/${u.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        isActive: next,
        accountStatus: next ? "ACTIVE" : "SUSPENDED",
      }),
    });
    setFeedback(`Updated access for ${u.email}.`);
    await load();
  };

  return (
    <AdminShell
      title="Access & Role Management"
      subtitle="Authorize administrators for Email OTP sign-in and enforce Role-Based Access Control (RBAC)."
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
              <span>Authorize Administrator</span>
            </button>
          </div>

          {showAdd && (
            <form
              onSubmit={handleCreate}
              className="bg-white border border-[#2463A6]/40 rounded-[16px] p-6 space-y-4"
            >
              <h3 className="text-sm font-bold text-[#10264A]">Authorize New Admin Email</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  required
                  placeholder="Full Name *"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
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
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm bg-white"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[10px] bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
                >
                  Authorize Admin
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

          <div className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] border-b border-[#E1E6EC] text-[#526477] uppercase">
                <tr>
                  <th className="px-5 py-3.5">Administrator</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Last Login</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E6EC]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#FAF9F6]">
                    <td className="px-5 py-4">
                      <p className="font-bold text-[#10264A]">{u.name}</p>
                      <p className="text-[#526477]">{u.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F1F6FB] border border-[#D8E2EE] font-semibold text-[#2463A6]">
                        <Shield className="w-3 h-3" />
                        {u.role.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <AdminStatusBadge status={u.accountStatus} />
                    </td>
                    <td className="px-5 py-4 text-[#526477]">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString("en-IN") : "Never"}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleActive(u)}
                        className="px-3 py-1.5 rounded-lg border border-[#D8E2EE] text-xs font-semibold hover:bg-[#FAF9F6] cursor-pointer"
                      >
                        {u.isActive ? "Suspend" : "Activate"}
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
