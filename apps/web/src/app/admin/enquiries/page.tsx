"use client";

import React, { useEffect, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";

const STATUSES = ["NEW", "CONTACTED", "IN_PROGRESS", "CONVERTED", "CLOSED"];

export default function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selected, setSelected] = useState<any | null>(null);
  const [responseText, setResponseText] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [newForm, setNewForm] = useState({ name: "", email: "", phone: "", courseId: "", subject: "", message: "" });
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    const [eRes, cRes] = await Promise.all([
      adminFetch<{ enquiries: any[] }>("/admin/v3/enquiries"),
      adminFetch<{ courses: any[] }>("/admin/courses"),
    ]);
    setEnquiries(eRes.enquiries || []);
    setCourses(cRes.courses || []);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const filtered = enquiries.filter((e) => {
    const matchStatus = statusFilter === "ALL" || e.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      (e.name || "").toLowerCase().includes(q) ||
      (e.email || "").toLowerCase().includes(q) ||
      (e.subject || "").toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const handleAdd = async (ev: React.FormEvent) => {
    ev.preventDefault();
    await adminFetch("/admin/v3/enquiries", {
      method: "POST",
      body: JSON.stringify(newForm),
    });
    setNewForm({ name: "", email: "", phone: "", courseId: "", subject: "", message: "" });
    setFeedback("Enquiry recorded.");
    await load();
  };

  const handleUpdate = async (id: string, patch: any) => {
    await adminFetch(`/admin/v3/enquiries/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    setFeedback("Enquiry updated.");
    await load();
  };

  const handleConvert = async (id: string) => {
    await adminFetch(`/admin/v3/enquiries/${id}/convert`, { method: "POST" });
    setFeedback("Enquiry marked Converted.");
    await load();
  };

  const handleDelete = async (id: string) => {
    await adminFetch(`/admin/v3/enquiries/${id}`, { method: "DELETE" });
    if (selected?.id === id) setSelected(null);
    setFeedback("Enquiry deleted.");
    await load();
  };

  return (
    <AdminShell title="Enquiry Management" subtitle="Track, respond to, follow up, and convert website and student enquiries.">
      {() => (
        <div className="space-y-6">
          {feedback && (
            <div className="p-3 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
              {feedback}
            </div>
          )}

          {/* Add Manual Enquiry */}
          <form onSubmit={handleAdd} className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#2463A6]">Add Manual Enquiry</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <input required placeholder="Name *" value={newForm.name} onChange={(e) => setNewForm({ ...newForm, name: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              <input required type="email" placeholder="Email *" value={newForm.email} onChange={(e) => setNewForm({ ...newForm, email: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              <input placeholder="Phone" value={newForm.phone} onChange={(e) => setNewForm({ ...newForm, phone: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              <select value={newForm.courseId} onChange={(e) => setNewForm({ ...newForm, courseId: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white">
                <option value="">Select Course</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
              <input required placeholder="Subject *" value={newForm.subject} onChange={(e) => setNewForm({ ...newForm, subject: e.target.value })} className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
              <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#17324D] text-white text-xs font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5 text-[#C49A59]" /> Add
              </button>
            </div>
            <input placeholder="Enquiry message..." value={newForm.message} onChange={(e) => setNewForm({ ...newForm, message: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
          </form>

          {/* Filters */}
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 text-[#718096] absolute left-3 top-2.5" />
              <input placeholder="Search enquiries..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-9 pr-3 py-2 rounded-[10px] border border-[#D8E2EE] bg-white text-xs" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["ALL", ...STATUSES].map((st) => (
                <button key={st} type="button" onClick={() => setStatusFilter(st)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${statusFilter === st ? "bg-[#17324D] text-white" : "bg-white border border-[#E1E6EC] text-[#526477]"}`}>
                  {st.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>

          {/* List + Detail */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#E1E6EC] rounded-[16px] divide-y divide-[#E1E6EC]">
              {filtered.length === 0 ? (
                <p className="p-8 text-xs text-[#526477] text-center">No enquiries match your filter.</p>
              ) : filtered.map((enq) => (
                <div key={enq.id} onClick={() => { setSelected(enq); setResponseText(enq.adminResponse || ""); setInternalNote(enq.internalNote || ""); setFollowUpDate(enq.followUpDate || ""); }} className={`p-4 cursor-pointer flex items-start justify-between gap-3 ${selected?.id === enq.id ? "bg-[#F1F6FB]" : "hover:bg-[#FAF9F6]"}`}>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#10264A]">{enq.name}</span>
                      <AdminStatusBadge status={enq.status} />
                    </div>
                    <p className="text-xs font-semibold text-[#2463A6]">{enq.subject}</p>
                    <p className="text-xs text-[#526477]">{enq.message}</p>
                  </div>
                  <button type="button" onClick={(ev) => { ev.stopPropagation(); handleDelete(enq.id); }} className="p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-4">
              {!selected ? (
                <p className="text-xs text-[#526477]">Select an enquiry to respond, update status, or convert to enrollment.</p>
              ) : (
                <>
                  <div>
                    <h3 className="text-base font-bold text-[#10264A]">{selected.name}</h3>
                    <p className="text-xs text-[#526477]">{selected.email} · {selected.phone}</p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#10264A] mb-1">Status</label>
                    <select value={selected.status} onChange={(e) => { handleUpdate(selected.id, { status: e.target.value }); setSelected({ ...selected, status: e.target.value }); }} className="w-full px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white">
                      {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#10264A] mb-1">Response to Student</label>
                    <textarea rows={3} value={responseText} onChange={(e) => setResponseText(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#10264A] mb-1">Internal Note &amp; Follow-up Date</label>
                    <input placeholder="Internal note..." value={internalNote} onChange={(e) => setInternalNote(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs mb-2" />
                    <input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs" />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => handleUpdate(selected.id, { adminResponse: responseText, internalNote, followUpDate })} className="px-4 py-2 rounded-lg bg-[#17324D] text-white text-xs font-semibold cursor-pointer">
                      Save Response
                    </button>
                    <button type="button" onClick={() => handleConvert(selected.id)} className="px-4 py-2 rounded-lg bg-[#15803D] text-white text-xs font-semibold cursor-pointer">
                      Convert to Enrollment
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
