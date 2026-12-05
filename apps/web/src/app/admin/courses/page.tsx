"use client";

import React, { useEffect, useState } from "react";
import { Calendar, Copy, Plus, Trash2 } from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [mentors, setMentors] = useState<any[]>([]);
  const [tab, setTab] = useState<"courses" | "batches">("courses");
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [showAddBatch, setShowAddBatch] = useState(false);
  const [courseForm, setCourseForm] = useState({
    title: "",
    slug: "",
    durationHours: 30,
    summary: "",
    overview: "",
    idealFor: "B.Com, BBA, BCA & MBA Students",
    feeDisplay: "Contact Admissions",
  });
  const [batchForm, setBatchForm] = useState({
    courseId: "",
    batchCode: "",
    name: "",
    learningMode: "Classroom (Rajajinagar)",
    schedule: "Sat & Sun · 10:00 AM – 1:00 PM",
    capacity: 25,
    status: "UPCOMING",
    mentorId: "",
  });
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    try {
      const [cRes, bRes, mRes] = await Promise.all([
        adminFetch<{ courses: any[] }>("/admin/courses-full"),
        adminFetch<{ batches: any[] }>("/admin/batches"),
        adminFetch<{ mentors: any[] }>("/admin/mentors"),
      ]);
      setCourses(cRes.courses || []);
      setBatches(bRes.batches || []);
      setMentors(mRes.mentors || []);
      if (!batchForm.courseId && cRes.courses?.[0]?.id) {
        setBatchForm((prev) => ({ ...prev, courseId: cRes.courses[0].id }));
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminFetch("/admin/courses-full", {
        method: "POST",
        body: JSON.stringify(courseForm),
      });
      setShowAddCourse(false);
      setCourseForm({
        title: "",
        slug: "",
        durationHours: 30,
        summary: "",
        overview: "",
        idealFor: "B.Com, BBA, BCA & MBA Students",
        feeDisplay: "Contact Admissions",
      });
      setFeedback("Course created successfully.");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not create course");
    }
  };

  const togglePublish = async (c: any) => {
    const nextStatus = c.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    await adminFetch(`/admin/courses-full/${c.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    });
    setFeedback(`Course "${c.title}" marked as ${nextStatus}.`);
    await load();
  };

  const handleDuplicate = async (id: string) => {
    await adminFetch(`/admin/courses-full/${id}/duplicate`, { method: "POST" });
    setFeedback("Course duplicated as draft.");
    await load();
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminFetch("/admin/batches", {
        method: "POST",
        body: JSON.stringify({
          ...batchForm,
          capacity: Number(batchForm.capacity),
          mentorId: batchForm.mentorId || undefined,
        }),
      });
      setShowAddBatch(false);
      setFeedback("Batch created successfully.");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not create batch");
    }
  };

  const handleDeleteBatch = async (id: string) => {
    await adminFetch(`/admin/batches/${id}`, { method: "DELETE" });
    setFeedback("Batch deleted.");
    await load();
  };

  return (
    <AdminShell
      title="Courses & Batches"
      subtitle="Manage VLearnin certification programmes, publish status, syllabus, and cohort batches."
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

          {/* Tabs + Action */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex bg-white border border-[#E1E6EC] rounded-[12px] p-1">
              <button
                type="button"
                onClick={() => setTab("courses")}
                className={`px-4 py-2 rounded-[9px] text-xs font-semibold cursor-pointer ${
                  tab === "courses" ? "bg-[#17324D] text-white" : "text-[#526477]"
                }`}
              >
                Courses ({courses.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("batches")}
                className={`px-4 py-2 rounded-[9px] text-xs font-semibold cursor-pointer ${
                  tab === "batches" ? "bg-[#17324D] text-white" : "text-[#526477]"
                }`}
              >
                Batches ({batches.length})
              </button>
            </div>

            {tab === "courses" ? (
              <button
                type="button"
                onClick={() => setShowAddCourse((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#C49A59]" />
                <span>Add Course</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAddBatch((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-[#C49A59]" />
                <span>Create Batch</span>
              </button>
            )}
          </div>

          {showAddCourse && tab === "courses" && (
            <form
              onSubmit={handleCreateCourse}
              className="bg-white border border-[#2463A6]/40 rounded-[16px] p-6 space-y-4"
            >
              <h3 className="text-sm font-bold text-[#10264A]">Create New Certification Course</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  required
                  placeholder="Course Title *"
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  required
                  placeholder="URL Slug (e.g. python-analytics) *"
                  value={courseForm.slug}
                  onChange={(e) => setCourseForm({ ...courseForm, slug: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  type="number"
                  placeholder="Duration Hours"
                  value={courseForm.durationHours}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, durationHours: Number(e.target.value) })
                  }
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Short Summary"
                value={courseForm.summary}
                onChange={(e) => setCourseForm({ ...courseForm, summary: e.target.value })}
                className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[10px] bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Course
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddCourse(false)}
                  className="px-4 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {showAddBatch && tab === "batches" && (
            <form
              onSubmit={handleCreateBatch}
              className="bg-white border border-[#2463A6]/40 rounded-[16px] p-6 space-y-4"
            >
              <h3 className="text-sm font-bold text-[#10264A]">Create Course Batch</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <select
                  required
                  value={batchForm.courseId}
                  onChange={(e) => setBatchForm({ ...batchForm, courseId: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm bg-white"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Batch Code (e.g. VLN-AI-2026-W2)"
                  value={batchForm.batchCode}
                  onChange={(e) => setBatchForm({ ...batchForm, batchCode: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  required
                  placeholder="Batch Name"
                  value={batchForm.name}
                  onChange={(e) => setBatchForm({ ...batchForm, name: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  placeholder="Schedule"
                  value={batchForm.schedule}
                  onChange={(e) => setBatchForm({ ...batchForm, schedule: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  type="number"
                  placeholder="Capacity"
                  value={batchForm.capacity}
                  onChange={(e) => setBatchForm({ ...batchForm, capacity: Number(e.target.value) })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <select
                  value={batchForm.mentorId}
                  onChange={(e) => setBatchForm({ ...batchForm, mentorId: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm bg-white"
                >
                  <option value="">Assign Mentor (optional)</option>
                  {mentors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[10px] bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
                >
                  Create Batch
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddBatch(false)}
                  className="px-4 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {tab === "courses" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {courses.map((c) => (
                <div
                  key={c.id}
                  className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#2463A6]">
                          {c.category?.name || "Programme"}
                        </p>
                        <h3 className="text-base font-bold text-[#10264A] mt-0.5">{c.title}</h3>
                      </div>
                      <AdminStatusBadge status={c.status} />
                    </div>
                    <p className="text-xs text-[#526477] mt-2 line-clamp-2">{c.summary}</p>
                    <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-[#526477]">
                      <span>{c.durationHours} Hours</span>
                      <span>· {c.modules?.length || 0} Modules</span>
                      <span>· {c._count?.enrollments || 0} Enrollments</span>
                      <span>· {c._count?.certificates || 0} Certificates</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E1E6EC]">
                    <button
                      type="button"
                      onClick={() => togglePublish(c)}
                      className="px-3 py-1.5 rounded-lg border border-[#D8E2EE] text-xs font-semibold text-[#10264A] hover:bg-[#FAF9F6] cursor-pointer"
                    >
                      {c.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(c.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D8E2EE] text-xs font-semibold text-[#2463A6] hover:bg-[#F1F6FB] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Duplicate</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9F6] border-b border-[#E1E6EC] text-[#526477] uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5">Batch</th>
                    <th className="px-5 py-3.5">Course</th>
                    <th className="px-5 py-3.5">Mentor</th>
                    <th className="px-5 py-3.5">Seats</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E6EC]">
                  {batches.map((b) => (
                    <tr key={b.id} className="hover:bg-[#FAF9F6]">
                      <td className="px-5 py-4">
                        <p className="font-bold text-[#10264A]">{b.name}</p>
                        <p className="font-mono text-[11px] text-[#2463A6]">{b.batchCode}</p>
                        <p className="text-[#526477]">{b.schedule || b.learningMode}</p>
                      </td>
                      <td className="px-5 py-4 font-medium text-[#10264A]">{b.course?.title}</td>
                      <td className="px-5 py-4 text-[#526477]">{b.mentor?.fullName || "Unassigned"}</td>
                      <td className="px-5 py-4 font-mono">
                        {b._count?.enrollments || 0} / {b.capacity}
                      </td>
                      <td className="px-5 py-4">
                        <AdminStatusBadge status={b.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteBatch(b.id)}
                          className="p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                          title="Delete Batch"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
