"use client";

import React, { useState } from "react";
import { Save, ShieldCheck } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { adminFetch, AdminUser } from "@/lib/admin-auth";

function AdminProfileForm({ admin }: { admin: AdminUser }) {
  const [name, setName] = useState(admin.name);
  const [phone, setPhone] = useState(admin.phone || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      await adminFetch("/admin/profile", {
        method: "PATCH",
        body: JSON.stringify({ name, phone }),
      });
      setMessage("Administrator profile updated.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-5">
        <div>
          <h2 className="text-base font-bold text-[#10264A]">Profile Details</h2>
          <p className="text-xs text-[#526477]">{admin.email}</p>
        </div>
        {message && (
          <div className="p-3 rounded-[10px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
            {message}
          </div>
        )}
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#10264A] mb-1">Full Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#10264A] mb-1">Phone Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
          >
            <Save className="w-4 h-4 text-[#C49A59]" />
            <span>{saving ? "Saving..." : "Save Profile"}</span>
          </button>
        </form>
      </div>

      <div className="lg:col-span-5 bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#2463A6]" />
          <h2 className="text-base font-bold text-[#10264A]">Effective RBAC Permissions</h2>
        </div>
        <p className="text-xs text-[#526477]">
          Role: <strong className="text-[#10264A]">{admin.role.replace(/_/g, " ")}</strong>
        </p>
        <div className="flex flex-wrap gap-1.5">
          {(admin.permissions || []).map((p) => (
            <span
              key={p}
              className="px-2.5 py-1 rounded-md bg-[#F1F6FB] border border-[#D8E2EE] text-[11px] font-mono text-[#2463A6]"
            >
              {p}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdminProfilePage() {
  return (
    <AdminShell
      title="Administrator Profile"
      subtitle="Manage your personal administrator details and inspect active RBAC permissions."
    >
      {({ admin }) => <AdminProfileForm admin={admin} />}
    </AdminShell>
  );
}
