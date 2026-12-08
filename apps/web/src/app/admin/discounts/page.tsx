"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";

const DISCOUNT_TYPES = [
  "PERCENTAGE",
  "FIXED",
  "EARLY_BIRD",
  "ENROLLMENT",
  "GROUP",
  "VENDOR_REFERRAL",
  "FESTIVAL",
];

export default function AdminDiscountsPage() {
  const [discounts, setDiscounts] = useState<any[]>([]);
  const [form, setForm] = useState({
    code: "",
    title: "",
    type: "PERCENTAGE",
    value: 20,
    maxUses: 100,
    startDate: "",
    expiryDate: "",
    showBanner: false,
    bannerText: "",
  });
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    const res = await adminFetch<{ discounts: any[] }>("/admin/v3/discounts");
    setDiscounts(res.discounts || []);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminFetch("/admin/v3/discounts", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setForm({ code: "", title: "", type: "PERCENTAGE", value: 20, maxUses: 100, startDate: "", expiryDate: "", showBanner: false, bannerText: "" });
    setFeedback("Discount offer created.");
    await load();
  };

  const handleToggle = async (id: string, patch: any) => {
    await adminFetch(`/admin/v3/discounts/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    setFeedback("Offer updated.");
    await load();
  };

  const handleDelete = async (id: string) => {
    await adminFetch(`/admin/v3/discounts/${id}`, { method: "DELETE" });
    setFeedback("Offer deleted.");
    await load();
  };

  return (
    <AdminShell title="Discounts & Offers" subtitle="Create coupon codes, percentage/fixed discounts, usage limits, and landing page promotional banners.">
      {() => (
        <div className="space-y-6">
          {feedback && (
            <div className="p-3 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
              {feedback}
            </div>
          )}

          <form onSubmit={handleCreate} className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#2463A6]">Create Discount / Coupon Code</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <input required placeholder="Code (e.g. FEST25) *" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs font-mono" />
              <input required placeholder="Offer Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white">
                {DISCOUNT_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
              </select>
              <input required type="number" placeholder="Value (% or ₹)" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              <input type="number" placeholder="Max Uses" value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#17324D] text-white text-xs font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5 text-[#C49A59]" /> Create Offer
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              <label className="flex items-center gap-2 text-xs text-[#10264A] font-medium">
                <input type="checkbox" checked={form.showBanner} onChange={(e) => setForm({ ...form, showBanner: e.target.checked })} />
                <span>Show Promotional Banner on Landing Page</span>
              </label>
            </div>
            {form.showBanner && (
              <input placeholder="Landing page banner text..." value={form.bannerText} onChange={(e) => setForm({ ...form, bannerText: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
            )}
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {discounts.map((d) => (
              <div key={d.id} className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block px-2.5 py-1 rounded bg-[#F1F6FB] border border-[#D8E2EE] text-xs font-mono font-bold text-[#2463A6]">
                      {d.code}
                    </span>
                    <h3 className="font-bold text-sm text-[#10264A] mt-2">{d.title}</h3>
                  </div>
                  <AdminStatusBadge status={d.isActive ? "ACTIVE" : "INACTIVE"} />
                </div>
                <p className="text-xs text-[#526477]">
                  Type: <strong>{d.type}</strong> · Value: <strong>{d.type === "FIXED" ? `₹${d.value}` : `${d.value}%`}</strong> · Used: {d.usedCount || 0}/{d.maxUses}
                </p>
                {d.bannerText && (
                  <p className="text-[11px] bg-[#FFFBEB] text-[#B45309] px-3 py-1.5 rounded-lg border border-[#FDE68A]">
                    Banner: {d.bannerText}
                  </p>
                )}
                <div className="pt-2 border-t border-[#E1E6EC] flex items-center justify-between gap-2">
                  <div className="flex gap-2">
                    <button type="button" onClick={() => handleToggle(d.id, { isActive: !d.isActive })} className="px-3 py-1.5 rounded-lg border border-[#D8E2EE] text-xs font-semibold cursor-pointer">
                      {d.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button type="button" onClick={() => handleToggle(d.id, { showBanner: !d.showBanner })} className="px-3 py-1.5 rounded-lg border border-[#D8E2EE] text-xs font-semibold cursor-pointer">
                      {d.showBanner ? "Hide Banner" : "Publish Banner"}
                    </button>
                  </div>
                  <button type="button" onClick={() => handleDelete(d.id)} className="p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer">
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
