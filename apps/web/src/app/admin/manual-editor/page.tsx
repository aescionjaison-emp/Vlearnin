"use client";

import React, { useEffect, useState } from "react";
import Link from "@/components/SafeLink";
import { CheckCircle2, Eye, Save } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";
import {
  DEFAULT_SITE_CONTENT,
  loadLocalSiteContent,
  persistSiteContent,
  setValueByPath,
  SiteContent,
} from "@/lib/site-content";

export default function AdminManualEditorPage() {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [activeSection, setActiveSection] = useState<"brand" | "hero" | "intro" | "cta" | "json">("hero");
  const [rawJson, setRawJson] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    const draftRaw =
      typeof window !== "undefined"
        ? window.localStorage.getItem("vlearnin_site_content_draft")
        : null;
    const loaded = draftRaw ? (JSON.parse(draftRaw) as SiteContent) : loadLocalSiteContent();
    setContent(loaded);
    setRawJson(JSON.stringify(loaded, null, 2));
  }, []);

  const updateField = (path: string, value: unknown) => {
    const next = setValueByPath(content, path, value);
    setContent(next);
    setRawJson(JSON.stringify(next, null, 2));
    if (typeof window !== "undefined") {
      window.localStorage.setItem("vlearnin_site_content_draft", JSON.stringify(next));
    }
  };

  const handleSaveDraft = async () => {
    const payload = activeSection === "json" ? (JSON.parse(rawJson) as SiteContent) : content;
    setContent(payload);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("vlearnin_site_content_draft", JSON.stringify(payload));
    }
    try {
      await adminFetch("/admin/editor/draft", {
        method: "PUT",
        body: JSON.stringify({ pageKey: "site_content", contentJson: payload }),
      });
    } catch {
      // local draft saved
    }
    setFeedback("Draft saved (synchronized with Live Visual Website Editor).");
  };

  const handlePublish = async () => {
    const payload = activeSection === "json" ? (JSON.parse(rawJson) as SiteContent) : content;
    await persistSiteContent(payload);
    try {
      await adminFetch("/admin/editor/publish", {
        method: "POST",
        body: JSON.stringify({
          pageKey: "site_content",
          key: "site_content",
          section: "global",
          content: payload,
          summary: "Published from Manual Website Editor",
        }),
      });
    } catch {
      // published locally
    }
    setFeedback("Changes published live!");
  };

  return (
    <AdminShell
      title="Manual Website Editor"
      subtitle="Structured section-by-section editor synchronized with the Live Visual Website Editor."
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

          <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: "hero", label: "Hero Slides" },
                { id: "intro", label: "Brand Intro" },
                { id: "cta", label: "CTA Banner" },
                { id: "brand", label: "Brand & Contact" },
                { id: "json", label: "Raw JSON" },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSection(s.id as any)}
                  className={`px-3.5 py-2 rounded-[10px] text-xs font-semibold cursor-pointer ${
                    activeSection === s.id
                      ? "bg-[#17324D] text-white"
                      : "bg-[#FAF9F6] text-[#526477]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/admin/visual-editor"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold text-[#2463A6]"
              >
                <Eye className="w-3.5 h-3.5" /> Open Visual Editor
              </Link>
              <button
                type="button"
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-[#2463A6]" /> Save Draft
              </button>
              <button
                type="button"
                onClick={handlePublish}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Publish Live
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-5">
            {activeSection === "hero" && (
              <div className="space-y-4 max-w-2xl">
                <h2 className="text-base font-bold text-[#10264A]">Primary Hero Slide</h2>
                <input
                  value={content.heroBanners[0]?.headlineWhite || ""}
                  onChange={(e) => updateField("heroBanners.0.headlineWhite", e.target.value)}
                  placeholder="Hero Headline"
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  value={content.heroBanners[0]?.headlineAccent || ""}
                  onChange={(e) => updateField("heroBanners.0.headlineAccent", e.target.value)}
                  placeholder="Hero Accent Headline"
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <textarea
                  rows={3}
                  value={content.heroBanners[0]?.description || ""}
                  onChange={(e) => updateField("heroBanners.0.description", e.target.value)}
                  placeholder="Hero Description"
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  value={content.heroBanners[0]?.image || ""}
                  onChange={(e) => updateField("heroBanners.0.image", e.target.value)}
                  placeholder="Hero Image Path"
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
              </div>
            )}

            {activeSection === "intro" && (
              <div className="space-y-4 max-w-2xl">
                <h2 className="text-base font-bold text-[#10264A]">Welcome to VLearnin Intro</h2>
                <input
                  value={content.brandIntro.heading}
                  onChange={(e) => updateField("brandIntro.heading", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <textarea
                  rows={3}
                  value={content.brandIntro.description}
                  onChange={(e) => updateField("brandIntro.description", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
              </div>
            )}

            {activeSection === "cta" && (
              <div className="space-y-4 max-w-2xl">
                <h2 className="text-base font-bold text-[#10264A]">Domains Section</h2>
                <input
                  value={content.domainsSection.heading}
                  onChange={(e) => updateField("domainsSection.heading", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <textarea
                  rows={3}
                  value={content.domainsSection.description}
                  onChange={(e) => updateField("domainsSection.description", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
              </div>
            )}

            {activeSection === "brand" && (
              <div className="space-y-4 max-w-2xl">
                <h2 className="text-base font-bold text-[#10264A]">Brand &amp; Campus Details</h2>
                <input
                  value={content.brand.name}
                  onChange={(e) => updateField("brand.name", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  value={content.brand.tagline}
                  onChange={(e) => updateField("brand.tagline", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
                <input
                  value={content.brand.address}
                  onChange={(e) => updateField("brand.address", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
              </div>
            )}

            {activeSection === "json" && (
              <textarea
                rows={18}
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                className="w-full p-4 rounded-[12px] border border-[#D8E2EE] font-mono text-xs bg-[#FAF9F6]"
              />
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
