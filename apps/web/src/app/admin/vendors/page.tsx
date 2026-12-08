"use client";

import React, { useEffect, useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";

export default function AdminVendorsPage() {
  const [vendors, setVendors] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [form, setForm] = useState({ name: "", email: "", phone: "", referralCode: "", discountPercent: 15, commissionPercent: 10 });
  const [assignForm, setAssignForm] = useState({ vendorId: "", studentId: "" });
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    const [vRes, sRes] = await Promise.all([
      adminFetch<{ vendors: any[] }>("/admin/v3/vendors"),
      adminFetch<{ students: any[] }>("/admin/students"),
    ]);
    setVendors(vRes.vendors || []);
    setStudents(sRes.students || []);
    if (vRes.vendors?.length && !assignForm.vendorId) {
      setAssignForm((prev) => ({ ...prev, vendorId: vRes.vendors[0].id }));
    }
  };

  useEffect(() => {
    load().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminFetch("/admin/v3/vendors", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setForm({ name: "", email: "", phone: "", referralCode: "", discountPercent: 15, commissionPercent: 10 });
    setFeedback("Vendor added with unique Vendor ID & Referral Code.");
    await load();
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignForm.vendorId || !assignForm.studentId) return;
    try {
      await adminFetch(`/admin/v3/vendors/${assignForm.vendorId}/assign-student`, {
        method: "POST",
        body: JSON.stringify({ studentId: assignForm.studentId }),
      });
      setFeedback("Student Reference ID linked to vendor.");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Assignment failed");
    }
  };

  const handleDelete = async (id: string) => {
    await adminFetch(`/admin/v3/vendors/${id}`, { method: "DELETE" });
    setFeedback("Vendor removed.");
    await load();
  };

  const exportCsv = () => {
    const rows = [
      ["Vendor ID", "Vendor Name", "Referral Code", "Discount %", "Commission %", "Referrals", "Converted"],
      ...vendors.map((v) => [
        v.vendorCode,
        v.name,
        v.referralCode,
        String(v.discountPercent),
        String(v.commissionPercent),
        String(v.referrals?.length || 0),
        String((v.referrals || []).filter((r: any) => r.status === "CONVERTED").length),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "vlearnin-vendor-referrals.csv";
    a.click();
  };

  return (
    <AdminShell title="Vendor & Referral Management" subtitle="Manage institutional/campus partners, generate referral codes, and link Student Reference IDs (no vendor login).">
      {() => (
        <div className="space-y-6">
          {feedback && (
            <div className="p-3 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
              {feedback}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <form onSubmit={handleCreate} className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[#2463A6]">Add Partner Vendor</p>
                <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8E2EE] text-xs font-semibold cursor-pointer">
                  <Download className="w-3.5 h-3.5" /> Export Report
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input required placeholder="Vendor Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
                <input placeholder="Referral Code (auto if empty)" value={form.referralCode} onChange={(e) => setForm({ ...form, referralCode: e.target.value.toUpperCase() })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs font-mono" />
                <input placeholder="Contact Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
                <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
                <input type="number" placeholder="Student Discount %" value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
                <input type="number" placeholder="Commission %" value={form.commissionPercent} onChange={(e) => setForm({ ...form, commissionPercent: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              </div>
              <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#17324D] text-white text-xs font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5 text-[#C49A59]" /> Create Vendor
              </button>
            </form>

            <form onSubmit={handleAssign} className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2463A6]">Assign Student Reference ID to Vendor</p>
              <p className="text-xs text-[#526477]">Share only the Student Reference ID (e.g. VL-REF-0001) with vendors; private credentials are never exposed.</p>
              <select value={assignForm.vendorId} onChange={(e) => setAssignForm({ ...assignForm, vendorId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white">
                {vendors.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.referralCode})</option>)}
              </select>
              <select required value={assignForm.studentId} onChange={(e) => setAssignForm({ ...assignForm, studentId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white">
                <option value="">Select Student *</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.fullName} — Ref: {s.referenceId || s.studentCode}</option>)}
              </select>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#2463A6] text-white text-xs font-semibold cursor-pointer">
                Link Student Reference ID
              </button>
            </form>
          </div>

          <div className="space-y-4">
            {vendors.map((v) => (
              <div key={v.id} className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#F1F6FB] border border-[#D8E2EE] text-[11px] font-mono font-bold text-[#2463A6]">{v.vendorCode}</span>
                      <span className="px-2 py-0.5 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[11px] font-mono font-bold text-[#B45309]">{v.referralCode}</span>
                      <AdminStatusBadge status={v.status} />
                    </div>
                    <h3 className="font-bold text-base text-[#10264A] mt-1.5">{v.name}</h3>
                    <p className="text-xs text-[#526477]">Discount: {v.discountPercent}% · Commission: {v.commissionPercent}% · Referrals: {v.referrals?.length || 0}</p>
                  </div>
                  <button type="button" onClick={() => handleDelete(v.id)} className="p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                {(v.referrals || []).length > 0 && (
                  <div className="pt-2 border-t border-[#E1E6EC] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {v.referrals.map((r: any) => (
                      <div key={r.id} className="p-2.5 rounded-lg bg-[#FAF9F6] border border-[#E1E6EC] text-xs flex items-center justify-between">
                        <span className="font-mono font-bold text-[#10264A]">{r.studentReferenceId}</span>
                        <AdminStatusBadge status={r.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
