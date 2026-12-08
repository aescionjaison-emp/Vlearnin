"use client";

import React, { useEffect, useState } from "react";
import { Code2, ExternalLink, History, Paintbrush, RotateCcw } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { loadLocalSiteContent, saveLocalSiteContent, SITE_VERSIONS_KEY } from "@/lib/site-content";

const EDITABLE_PAGES = [
  { route: "/", label: "Homepage", group: "Public Website" },
  { route: "/about/", label: "About Us", group: "Public Website" },
  { route: "/courses/", label: "Courses Catalogue", group: "Public Website" },
  { route: "/courses/ai-tools-for-commerce-business/", label: "Individual Course Detail", group: "Public Website" },
  { route: "/career-combos/", label: "Career Programmes", group: "Public Website" },
  { route: "/placement-assistance/", label: "Placement Assistance", group: "Public Website" },
  { route: "/academic-partnerships/", label: "Academic Partnerships", group: "Public Website" },
  { route: "/hire-from-vlearnin/", label: "Hire From VLearnin", group: "Public Website" },
  { route: "/contact/", label: "Contact Page", group: "Public Website" },
  { route: "/verify-certificate/sample/", label: "Certificate Verification", group: "Public Website" },
  { route: "/student/login/", label: "Student Login", group: "Auth & Portals" },
  { route: "/student/register/", label: "Student Registration", group: "Auth & Portals" },
  { route: "/student/dashboard/", label: "Student Dashboard", group: "Auth & Portals" },
  { route: "/admin/login/", label: "Admin Login", group: "Auth & Portals" },
];

export default function AdminWebsiteManagementPage() {
  const [versions, setVersions] = useState<any[]>([]);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SITE_VERSIONS_KEY);
      if (raw) setVersions(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const handleRestore = (ver: any) => {
    if (!ver?.content) return;
    saveLocalSiteContent(ver.content);
    setFeedback(`Restored website snapshot "${ver.label || ver.id}".`);
  };

  return (
    <AdminShell title="Website Management" subtitle="Manage all VLearnin pages, launch synchronized Visual or Manual Editors, and restore published versions.">
      {() => (
        <div className="space-y-6">
          {feedback && (
            <div className="p-3 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
              {feedback}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <a href="/admin/visual-editor/" className="bg-[#10264A] text-white rounded-[16px] p-6 flex items-center justify-between hover:bg-[#17324D] transition-colors">
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#C49A59]">Live Drag-and-Drop</span>
                <h3 className="text-lg font-bold">Open Full Live Visual Editor</h3>
                <p className="text-xs text-white/75">Click any heading, button, image, video, background, or section directly on the live website.</p>
              </div>
              <Paintbrush className="w-8 h-8 text-[#C49A59] shrink-0" />
            </a>

            <a href="/admin/manual-editor/" className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 flex items-center justify-between hover:border-[#2463A6] transition-colors">
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#2463A6]">Synchronized Form Controls</span>
                <h3 className="text-lg font-bold text-[#10264A]">Open Manual Website Editor</h3>
                <p className="text-xs text-[#526477]">Edit structured fields, SEO, navigation, footer, and global tokens synced 1:1 with Visual Editor.</p>
              </div>
              <Code2 className="w-8 h-8 text-[#2463A6] shrink-0" />
            </a>
          </div>

          <div className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E1E6EC]">
              <h3 className="text-base font-bold text-[#10264A]">Complete Editable Page Inventory ({EDITABLE_PAGES.length})</h3>
            </div>
            <div className="divide-y divide-[#E1E6EC]">
              {EDITABLE_PAGES.map((p) => (
                <div key={p.route} className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-[#10264A]">{p.label}</p>
                    <p className="text-[11px] font-mono text-[#526477]">{p.route} · {p.group}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a href={`/admin/visual-editor/?page=${encodeURIComponent(p.route)}`} className="px-3 py-1.5 rounded-lg bg-[#17324D] text-white font-semibold">
                      Edit Visually
                    </a>
                    <a href={p.route} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D8E2EE] text-[#10264A] font-semibold">
                      <span>View Live</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-3">
            <h3 className="text-base font-bold text-[#10264A] flex items-center gap-2">
              <History className="w-4 h-4 text-[#2463A6]" />
              <span>Published Version History ({versions.length})</span>
            </h3>
            {versions.length === 0 ? (
              <p className="text-xs text-[#526477]">No published versions saved yet. Publish from Visual or Manual Editor to create a version snapshot (Current theme: {loadLocalSiteContent().brand.name}).</p>
            ) : (
              <div className="space-y-2">
                {versions.map((v, i) => (
                  <div key={v.id || i} className="p-3 rounded-lg bg-[#FAF9F6] border border-[#E1E6EC] flex items-center justify-between text-xs">
                    <span><strong>{v.label || "Snapshot"}</strong> · {v.createdAt ? new Date(v.createdAt).toLocaleString() : ""}</span>
                    <button type="button" onClick={() => handleRestore(v)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#D8E2EE] font-semibold cursor-pointer">
                      <RotateCcw className="w-3 h-3" /> Restore
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
