"use client";

import React, { useEffect, useState } from "react";
import { Award, Download, FileArchive, Paintbrush, Plus, RefreshCw, ShieldAlert } from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { getApiUrl } from "@/lib/api";
import { adminFetch } from "@/lib/admin-auth";

export default function AdminCertificatesPage() {
  const [tab, setTab] = useState<"issued" | "designer" | "issue">("issued");
  const [certificates, setCertificates] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [issueForm, setIssueForm] = useState({
    studentId: "",
    courseId: "",
    templateId: "",
    grade: "Distinction",
    instructorName: "VLearnin Academic Board",
  });
  const [designer, setDesigner] = useState({
    name: "VLearnin Classic Navy & Gold",
    primaryColor: "#10264A",
    accentColor: "#C49A59",
    titleText: "CERTIFICATE OF PRACTICAL COMPLETION",
    subtitleText: "THE V-WAY TO LEARN, BUILD & LEAD",
    signatoryName: "VLearnin Academic Board",
    signatoryTitle: "Director of Academic Programs, Bengaluru",
  });
  const [bulkSelected, setBulkSelected] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    try {
      const [cRes, tRes, sRes, crRes] = await Promise.all([
        adminFetch<{ certificates: any[] }>("/admin/certificates-full"),
        adminFetch<{ templates: any[] }>("/admin/certificate-templates"),
        adminFetch<{ students: any[] }>("/admin/students"),
        adminFetch<{ courses: any[] }>("/admin/courses-full"),
      ]);
      setCertificates(cRes.certificates || []);
      setTemplates(tRes.templates || []);
      setStudents(sRes.students || []);
      setCourses(crRes.courses || []);
      if (!issueForm.studentId && sRes.students?.[0]?.id) {
        setIssueForm((prev) => ({
          ...prev,
          studentId: sRes.students[0].id,
          courseId: crRes.courses?.[0]?.id || "",
          templateId: tRes.templates?.[0]?.id || "",
        }));
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleIssueSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminFetch<{ certificate: any }>("/admin/certificates-full/issue", {
        method: "POST",
        body: JSON.stringify(issueForm),
      });
      setFeedback(`Issued certificate ${res.certificate.certificateId}.`);
      setTab("issued");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not issue certificate");
    }
  };

  const handleBulkZip = async () => {
    if (bulkSelected.length === 0 || !issueForm.courseId) {
      setFeedback("Select at least one student and a course for bulk ZIP generation.");
      return;
    }
    try {
      const items = bulkSelected.map((studentId) => ({
        studentId,
        courseId: issueForm.courseId,
        grade: issueForm.grade,
        instructorName: issueForm.instructorName,
      }));
      const res = (await adminFetch("/admin/certificates-full/bulk-zip", {
        method: "POST",
        body: JSON.stringify({ items, templateId: issueForm.templateId || undefined }),
      })) as unknown as Response;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `VLearnin-Bulk-Certificates.zip`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback(`Generated bulk ZIP for ${items.length} students.`);
      setBulkSelected([]);
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Bulk ZIP generation failed");
    }
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminFetch("/admin/certificate-templates", {
        method: "POST",
        body: JSON.stringify({
          name: designer.name,
          isDefault: true,
          layoutJson: designer,
        }),
      });
      setFeedback("Certificate template saved.");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not save template");
    }
  };

  const handleRevoke = async (id: string) => {
    await adminFetch(`/admin/certificates-full/${id}/revoke`, {
      method: "POST",
      body: JSON.stringify({ reason: "Revoked via Admin Portal" }),
    });
    setFeedback("Certificate revoked.");
    await load();
  };

  const handleReissue = async (id: string) => {
    await adminFetch(`/admin/certificates-full/${id}/reissue`, { method: "POST" });
    setFeedback("Certificate reissued.");
    await load();
  };

  return (
    <AdminShell
      title="Certificates & Visual Designer"
      subtitle="Design certificate templates, issue single or bulk ZIP credentials, and manage verification status."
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

          {/* Tabs */}
          <div className="inline-flex bg-white border border-[#E1E6EC] rounded-[12px] p-1">
            <button
              type="button"
              onClick={() => setTab("issued")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[9px] text-xs font-semibold cursor-pointer ${
                tab === "issued" ? "bg-[#17324D] text-white" : "text-[#526477]"
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Issued Registry ({certificates.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("issue")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[9px] text-xs font-semibold cursor-pointer ${
                tab === "issue" ? "bg-[#17324D] text-white" : "text-[#526477]"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Issue &amp; Bulk ZIP</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("designer")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[9px] text-xs font-semibold cursor-pointer ${
                tab === "designer" ? "bg-[#17324D] text-white" : "text-[#526477]"
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              <span>Visual Designer ({templates.length})</span>
            </button>
          </div>

          {tab === "issued" && (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9F6] border-b border-[#E1E6EC] text-[#526477] uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5">Credential ID</th>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Programme</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E6EC]">
                  {certificates.map((cert) => (
                    <tr key={cert.id} className="hover:bg-[#FAF9F6]">
                      <td className="px-5 py-4 font-mono font-bold text-[#2463A6]">
                        {cert.certificateId}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-bold text-[#10264A]">{cert.recipientName}</p>
                        <p className="text-[#526477]">{cert.student?.email}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#10264A]">{cert.programmeTitle}</p>
                        <p className="text-[#526477]">
                          Issued {new Date(cert.issueDate).toLocaleDateString("en-IN")}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <AdminStatusBadge status={cert.status} />
                      </td>
                      <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                        <a
                          href={getApiUrl(`/admin/certificates-full/${cert.id}/pdf`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8E2EE] text-[#10264A] hover:bg-[#FAF9F6] font-semibold"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </a>
                        {cert.status === "ACTIVE" ? (
                          <button
                            type="button"
                            onClick={() => handleRevoke(cert.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2] font-semibold cursor-pointer"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Revoke</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleReissue(cert.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#BBF7D0] text-[#15803D] hover:bg-[#ECFDF3] font-semibold cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Reissue</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "issue" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleIssueSingle}
                className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-4"
              >
                <h3 className="text-sm font-bold text-[#10264A]">Single Certificate Issuance</h3>
                <div>
                  <label className="block text-xs font-semibold text-[#10264A] mb-1">Student</label>
                  <select
                    required
                    value={issueForm.studentId}
                    onChange={(e) => setIssueForm({ ...issueForm, studentId: e.target.value })}
                    className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName} ({s.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#10264A] mb-1">Course</label>
                  <select
                    required
                    value={issueForm.courseId}
                    onChange={(e) => setIssueForm({ ...issueForm, courseId: e.target.value })}
                    className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#10264A] mb-1">Grade</label>
                    <input
                      value={issueForm.grade}
                      onChange={(e) => setIssueForm({ ...issueForm, grade: e.target.value })}
                      className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#10264A] mb-1">Template</label>
                    <select
                      value={issueForm.templateId}
                      onChange={(e) => setIssueForm({ ...issueForm, templateId: e.target.value })}
                      className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
                    >
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
                >
                  Issue Certificate &amp; Notify Student
                </button>
              </form>

              <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-4">
                <h3 className="text-sm font-bold text-[#10264A] flex items-center gap-2">
                  <FileArchive className="w-4 h-4 text-[#C49A59]" />
                  <span>Bulk Certificate ZIP Generator</span>
                </h3>
                <p className="text-xs text-[#526477]">
                  Select multiple students to issue verified certificates for the chosen course and download all PDFs in one ZIP archive.
                </p>
                <div className="max-h-48 overflow-y-auto border border-[#E1E6EC] rounded-[10px] divide-y divide-[#E1E6EC]">
                  {students.map((s) => {
                    const checked = bulkSelected.includes(s.id);
                    return (
                      <label
                        key={s.id}
                        className="flex items-center gap-3 px-3 py-2 text-xs hover:bg-[#FAF9F6] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setBulkSelected((prev) =>
                              checked ? prev.filter((id) => id !== s.id) : [...prev, s.id],
                            )
                          }
                        />
                        <span className="font-semibold text-[#10264A]">{s.fullName}</span>
                        <span className="text-[#526477] ml-auto">{s.studentCode}</span>
                      </label>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleBulkZip}
                  className="px-5 py-2.5 rounded-[10px] bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
                >
                  Generate Bulk ZIP ({bulkSelected.length} selected)
                </button>
              </div>
            </div>
          )}

          {tab === "designer" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSaveTemplate}
                className="lg:col-span-4 bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-3"
              >
                <h3 className="text-sm font-bold text-[#10264A]">Template Settings</h3>
                <input
                  required
                  placeholder="Template Name"
                  value={designer.name}
                  onChange={(e) => setDesigner({ ...designer, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
                />
                <input
                  placeholder="Title Text"
                  value={designer.titleText}
                  onChange={(e) => setDesigner({ ...designer, titleText: e.target.value })}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
                />
                <input
                  placeholder="Subtitle"
                  value={designer.subtitleText}
                  onChange={(e) => setDesigner({ ...designer, subtitleText: e.target.value })}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
                />
                <input
                  placeholder="Signatory Name"
                  value={designer.signatoryName}
                  onChange={(e) => setDesigner({ ...designer, signatoryName: e.target.value })}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
                />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Primary Color</label>
                    <input
                      type="color"
                      value={designer.primaryColor}
                      onChange={(e) => setDesigner({ ...designer, primaryColor: e.target.value })}
                      className="w-full h-9 rounded-lg border border-[#D8E2EE]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Gold Accent</label>
                    <input
                      type="color"
                      value={designer.accentColor}
                      onChange={(e) => setDesigner({ ...designer, accentColor: e.target.value })}
                      className="w-full h-9 rounded-lg border border-[#D8E2EE]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
                >
                  Save as Default Template
                </button>
              </form>

              <div className="lg:col-span-8 bg-white border border-[#E1E6EC] rounded-[16px] p-6">
                <div
                  className="aspect-[1.414/1] w-full rounded-[12px] p-8 flex flex-col justify-between text-center border-4 bg-[#FAF9F6]"
                  style={{ borderColor: designer.primaryColor }}
                >
                  <div className="space-y-1">
                    <p
                      className="text-xs font-bold tracking-[0.25em] uppercase"
                      style={{ color: designer.accentColor }}
                    >
                      VLearnin Academy · Bengaluru
                    </p>
                    <h2
                      className="text-xl sm:text-2xl font-bold tracking-wide"
                      style={{ color: designer.primaryColor }}
                    >
                      {designer.titleText}
                    </h2>
                    <p className="text-[11px] tracking-widest text-[#526477]">
                      {designer.subtitleText}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs text-[#526477]">THIS CERTIFIES THAT</p>
                    <p
                      className="text-2xl sm:text-3xl font-bold"
                      style={{ color: designer.primaryColor }}
                    >
                      Aarav Sharma
                    </p>
                    <p className="text-xs text-[#526477]">
                      has successfully completed the 30-hour practical certification programme in
                    </p>
                    <p className="text-base font-bold text-[#2463A6]">
                      Generative AI &amp; Prompt Engineering
                    </p>
                  </div>

                  <div className="flex items-end justify-between pt-4 border-t border-[#E1E6EC] text-left">
                    <div>
                      <p className="text-xs font-bold" style={{ color: designer.primaryColor }}>
                        {designer.signatoryName}
                      </p>
                      <p className="text-[10px] text-[#526477]">{designer.signatoryTitle}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-mono text-[#2463A6]">VLN-2026-XXXXXX</p>
                      <p className="text-[10px] text-[#526477]">QR Verified Credential</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
