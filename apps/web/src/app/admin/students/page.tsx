"use client";

import React, { useEffect, useState } from "react";
import { Plus, Search, UserPlus } from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newStudent, setNewStudent] = useState({
    fullName: "",
    email: "",
    phone: "",
    college: "",
    degree: "B.Com",
    password: "",
  });
  const [enrollTarget, setEnrollTarget] = useState<{ studentId: string; courseId: string } | null>(null);
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (statusFilter) params.set("status", statusFilter);
      const [sRes, cRes] = await Promise.all([
        adminFetch<{ students: any[] }>(`/admin/students?${params.toString()}`),
        adminFetch<{ courses: any[] }>("/admin/courses-full"),
      ]);
      setStudents(sRes.students || []);
      setCourses(cRes.courses || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminFetch("/admin/students", {
        method: "POST",
        body: JSON.stringify(newStudent),
      });
      setShowAdd(false);
      setNewStudent({ fullName: "", email: "", phone: "", college: "", degree: "B.Com", password: "" });
      setFeedback("Student added successfully.");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Failed to add student");
    }
  };

  const handleStatusChange = async (id: string, status: "ACTIVE" | "SUSPENDED" | "ARCHIVED") => {
    try {
      await adminFetch(`/admin/students/${id}/status`, {
        method: "POST",
        body: JSON.stringify({ status }),
      });
      setFeedback(`Student status updated to ${status}.`);
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollTarget?.studentId || !enrollTarget.courseId) return;
    try {
      await adminFetch(`/admin/students/${enrollTarget.studentId}/enroll`, {
        method: "POST",
        body: JSON.stringify({ courseId: enrollTarget.courseId }),
      });
      setEnrollTarget(null);
      setFeedback("Student enrolled in course.");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Enrollment failed");
    }
  };

  return (
    <AdminShell
      title="Students & Enrollments"
      subtitle="Manage student accounts, academic profiles, course enrollments, and account lifecycle."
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

          {/* Toolbar */}
          <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-1 items-center gap-2">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-[#718096] absolute left-3 top-3" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && load()}
                  placeholder="Search name, email, code, college..."
                  className="w-full pl-9 pr-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
              </div>
              <button
                type="button"
                onClick={load}
                className="px-4 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold text-[#10264A] hover:bg-[#FAF9F6] cursor-pointer"
              >
                Search
              </button>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold bg-white"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#C49A59]" />
              <span>Add Student</span>
            </button>
          </div>

          {/* Add Student Modal/Card */}
          {showAdd && (
            <form
              onSubmit={handleCreate}
              className="bg-white border border-[#2463A6]/40 rounded-[16px] p-6 space-y-4"
            >
              <h3 className="text-sm font-bold text-[#10264A]">Create New Student Record</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  required
                  placeholder="Full Name *"
                  value={newStudent.fullName}
                  onChange={(e) => setNewStudent({ ...newStudent, fullName: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  type="email"
                  required
                  placeholder="Email Address *"
                  value={newStudent.email}
                  onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  placeholder="Phone"
                  value={newStudent.phone}
                  onChange={(e) => setNewStudent({ ...newStudent, phone: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  placeholder="College Name"
                  value={newStudent.college}
                  onChange={(e) => setNewStudent({ ...newStudent, college: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  placeholder="Degree / Qualification"
                  value={newStudent.degree}
                  onChange={(e) => setNewStudent({ ...newStudent, degree: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  type="password"
                  placeholder="Initial Password (optional)"
                  value={newStudent.password}
                  onChange={(e) => setNewStudent({ ...newStudent, password: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[10px] bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Student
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

          {/* Quick Enroll Form */}
          {enrollTarget && (
            <form
              onSubmit={handleEnroll}
              className="bg-white border border-[#C49A59] rounded-[16px] p-5 flex flex-wrap items-center gap-3"
            >
              <span className="text-xs font-bold text-[#10264A]">Enroll Student in Course:</span>
              <select
                required
                value={enrollTarget.courseId}
                onChange={(e) => setEnrollTarget({ ...enrollTarget, courseId: e.target.value })}
                className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
              >
                <option value="">Select Course...</option>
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
                Confirm Enrollment
              </button>
              <button
                type="button"
                onClick={() => setEnrollTarget(null)}
                className="px-3 py-2 text-xs text-[#526477] cursor-pointer"
              >
                Cancel
              </button>
            </form>
          )}

          {/* Students Table */}
          <div className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] border-b border-[#E1E6EC] text-[#526477] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">College &amp; Degree</th>
                  <th className="px-5 py-3.5">Enrollments</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E6EC]">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-[#526477]">
                      Loading students...
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-[#526477]">
                      No student records found.
                    </td>
                  </tr>
                ) : (
                  students.map((s) => (
                    <tr key={s.id} className="hover:bg-[#FAF9F6]">
                      <td className="px-5 py-4">
                        <p className="font-bold text-[#10264A]">{s.fullName}</p>
                        <p className="text-[#526477]">{s.email}</p>
                        <p className="font-mono text-[11px] text-[#2463A6]">{s.studentCode}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-[#10264A]">{s.collegeName || "—"}</p>
                        <p className="text-[#526477]">{s.qualification || "—"}</p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          {(s.enrollments || []).length === 0 ? (
                            <span className="text-[#718096]">None</span>
                          ) : (
                            s.enrollments.map((enr: any) => (
                              <div key={enr.id} className="flex items-center gap-1.5">
                                <span className="font-medium text-[#10264A]">{enr.course?.title}</span>
                                <AdminStatusBadge status={enr.status} />
                              </div>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <AdminStatusBadge status={s.accountStatus} />
                      </td>
                      <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setEnrollTarget({
                              studentId: s.id,
                              courseId: courses[0]?.id || "",
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8E2EE] text-[#2463A6] hover:bg-[#F1F6FB] font-semibold cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Enroll</span>
                        </button>
                        {s.accountStatus === "ACTIVE" ? (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(s.id, "SUSPENDED")}
                            className="px-2.5 py-1.5 rounded-lg border border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2] font-semibold cursor-pointer"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(s.id, "ACTIVE")}
                            className="px-2.5 py-1.5 rounded-lg border border-[#BBF7D0] text-[#15803D] hover:bg-[#ECFDF3] font-semibold cursor-pointer"
                          >
                            Activate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
