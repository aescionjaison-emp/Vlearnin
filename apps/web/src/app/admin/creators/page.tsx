"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { CheckCircle2, Plus, ShieldAlert, XCircle } from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";

export default function AdminCreatorsPage() {
  const [creators, setCreators] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    designation: "Industry Instructor",
    expertise: "",
    password: "",
  });
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    try {
      const res = await adminFetch<{ creators: any[] }>("/admin/creators");
      setCreators(res.creators || []);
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
      await adminFetch("/admin/creators", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setShowAdd(false);
      setForm({ fullName: "", email: "", designation: "Industry Instructor", expertise: "", password: "" });
      setFeedback("Creator account created and activated.");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Failed to create creator");
    }
  };

  const action = async (id: string, act: "approve" | "reject" | "suspend") => {
    await adminFetch(`/admin/creators/${id}/${act}`, { method: "POST" });
    setFeedback(`Creator ${act}d successfully.`);
    await load();
  };

  return (
    <AdminShell
      title="Creator Management"
      subtitle="Review creator applications, authorize instructor accounts, and manage permissions."
    >
      {() => (
        <div className="space-y-6">
          {feedback && (
            <div className="p-3.5 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D] flex items-center justify-between">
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
              <span>Add Creator Account</span>
            </button>
          </div>

          {showAdd && (
            <form onSubmit={handleCreate} className="bg-white border border-[#2463A6]/40 rounded-[16px] p-6 space-y-4">
              <h3 className="text-sm font-bold text-[#10264A]">Create Authorized Creator</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  required
                  placeholder="Full Name *"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
                />
                <input
                  type="email"
                  required
                  placeholder="Email *"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
                />
                <input
                  placeholder="Designation"
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
                />
                <input
                  placeholder="Area of Expertise"
                  value={form.expertise}
                  onChange={(e) => setForm({ ...form, expertise: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs sm:col-span-2"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Temporary Password *"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
                />
              </div>
              <button type="submit" className="px-4 py-2 rounded-[10px] bg-[#2463A6] text-white text-xs font-semibold cursor-pointer">
                Create Creator
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {creators.map((c) => (
              <div key={c.id} className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden bg-[#F1F6FB] shrink-0 border border-[#D8E2EE]">
                    <Image
                      src={c.photoUrl || "/images/domain-analytics.jpg"}
                      alt={c.fullName}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-sm text-[#10264A] truncate">{c.fullName}</h3>
                      <AdminStatusBadge status={c.approvalStatus} />
                    </div>
                    <p className="text-xs text-[#2463A6] font-medium truncate">{c.designation}</p>
                    <p className="text-[11px] text-[#526477] truncate">{c.email}</p>
                  </div>
                </div>
                <p className="text-xs text-[#526477]">{c.expertise}</p>
                <div className="pt-3 border-t border-[#E1E6EC] flex flex-wrap gap-2">
                  {c.approvalStatus !== "ACTIVE" && (
                    <button
                      type="button"
                      onClick={() => action(c.id, "approve")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#ECFDF3] text-[#15803D] border border-[#BBF7D0] text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                  )}
                  {c.approvalStatus === "APPLICATION_PENDING" && (
                    <button
                      type="button"
                      onClick={() => action(c.id, "reject")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] text-xs font-semibold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  )}
                  {c.approvalStatus === "ACTIVE" && (
                    <button
                      type="button"
                      onClick={() => action(c.id, "suspend")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#FECACA] text-[#B91C1C] text-xs font-semibold cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" /> Suspend
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
