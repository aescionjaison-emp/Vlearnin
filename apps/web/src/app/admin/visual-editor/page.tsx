"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Code2,
  Eye,
  History,
  Image as ImageIcon,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Trash2,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";

export default function AdminVisualEditorPage() {
  const [mode, setMode] = useState<"visual" | "manual" | "media" | "history">("visual");
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [pageKey, setPageKey] = useState("home_hero");
  const [headline, setHeadline] = useState("The V-Way to Learn, Build & Lead.");
  const [subtext, setSubtext] = useState(
    "Practical 30-hour certification programmes in AI, Power BI, Financial Modelling & Digital Media in Bengaluru.",
  );
  const [ctaLabel, setCtaLabel] = useState("Explore Programmes");
  const [accentColor, setAccentColor] = useState("#2463A6");
  const [rawJson, setRawJson] = useState("");
  const [versions, setVersions] = useState<any[]>([]);
  const [media, setMedia] = useState<any[]>([]);
  const [newMedia, setNewMedia] = useState({ fileName: "", publicUrl: "", altText: "" });
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    try {
      const [edRes, mRes] = await Promise.all([
        adminFetch<{ published: any[]; drafts: any[]; versions: any[] }>("/admin/editor/pages"),
        adminFetch<{ media: any[] }>("/admin/media"),
      ]);
      setVersions(edRes.versions || []);
      setMedia(mRes.media || []);

      const draft = (edRes.drafts || []).find((d) => d.pageKey === pageKey);
      const pub = (edRes.published || []).find((p) => p.key === pageKey);
      const content = draft?.contentJson || pub?.content;
      if (content) {
        if (content.headline) setHeadline(content.headline);
        if (content.subtext) setSubtext(content.subtext);
        if (content.ctaLabel) setCtaLabel(content.ctaLabel);
        if (content.accentColor) setAccentColor(content.accentColor);
        setRawJson(JSON.stringify(content, null, 2));
      } else {
        setRawJson(
          JSON.stringify({ headline, subtext, ctaLabel, accentColor }, null, 2),
        );
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageKey]);

  const currentPayload = () => {
    if (mode === "manual") {
      return JSON.parse(rawJson);
    }
    return { headline, subtext, ctaLabel, accentColor };
  };

  const handleSaveDraft = async () => {
    try {
      const contentJson = currentPayload();
      await adminFetch("/admin/editor/draft", {
        method: "PUT",
        body: JSON.stringify({ pageKey, contentJson }),
      });
      setRawJson(JSON.stringify(contentJson, null, 2));
      setFeedback("Draft saved to database.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not save draft");
    }
  };

  const handlePublish = async () => {
    try {
      const content = currentPayload();
      await adminFetch("/admin/editor/publish", {
        method: "POST",
        body: JSON.stringify({
          pageKey,
          key: pageKey,
          section: pageKey,
          content,
          summary: `Published ${pageKey} from Visual Editor`,
        }),
      });
      setFeedback("Changes published live and version snapshot created.");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Publish failed");
    }
  };

  const handleRestoreVersion = async (versionId: string) => {
    await adminFetch(`/admin/editor/restore/${versionId}`, { method: "POST" });
    setFeedback("Version restored to live site content.");
    await load();
  };

  const handleAddMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminFetch("/admin/media", {
        method: "POST",
        body: JSON.stringify(newMedia),
      });
      setNewMedia({ fileName: "", publicUrl: "", altText: "" });
      setFeedback("Media asset added to library.");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Failed to add media");
    }
  };

  const handleDeleteMedia = async (id: string) => {
    await adminFetch(`/admin/media/${id}`, { method: "DELETE" });
    setFeedback("Media asset removed.");
    await load();
  };

  const previewWidth =
    device === "mobile" ? "max-w-[375px]" : device === "tablet" ? "max-w-[768px]" : "w-full";

  return (
    <AdminShell
      title="Dual-Mode Website Editor"
      subtitle="Edit VLearnin public sections visually or via JSON, preview across viewports, and manage versions & media."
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

          {/* Top Bar */}
          <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMode("visual")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-semibold cursor-pointer ${
                  mode === "visual" ? "bg-[#17324D] text-white" : "bg-[#FAF9F6] text-[#526477]"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Visual Mode</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRawJson(JSON.stringify({ headline, subtext, ctaLabel, accentColor }, null, 2));
                  setMode("manual");
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-semibold cursor-pointer ${
                  mode === "manual" ? "bg-[#17324D] text-white" : "bg-[#FAF9F6] text-[#526477]"
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Manual JSON Mode</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("media")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-semibold cursor-pointer ${
                  mode === "media" ? "bg-[#17324D] text-white" : "bg-[#FAF9F6] text-[#526477]"
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Media Library ({media.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("history")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-semibold cursor-pointer ${
                  mode === "history" ? "bg-[#17324D] text-white" : "bg-[#FAF9F6] text-[#526477]"
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Versions ({versions.length})</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold text-[#10264A] hover:bg-[#FAF9F6] cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-[#2463A6]" />
                <span>Save Draft</span>
              </button>
              <button
                type="button"
                onClick={handlePublish}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#2463A6] hover:bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Publish Live</span>
              </button>
            </div>
          </div>

          {mode === "visual" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Controls */}
              <div className="lg:col-span-4 bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#10264A] mb-1">
                    Section Key
                  </label>
                  <select
                    value={pageKey}
                    onChange={(e) => setPageKey(e.target.value)}
                    className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
                  >
                    <option value="home_hero">Home — Hero Showcase</option>
                    <option value="about_vision">About — Vision &amp; Mission</option>
                    <option value="brand_intro">Home — Brand Introduction</option>
                    <option value="academic_partnerships">Academic Partnerships Banner</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#10264A] mb-1">
                    Headline
                  </label>
                  <input
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#10264A] mb-1">
                    Description / Subtext
                  </label>
                  <textarea
                    rows={4}
                    value={subtext}
                    onChange={(e) => setSubtext(e.target.value)}
                    className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#10264A] mb-1">
                      CTA Label
                    </label>
                    <input
                      value={ctaLabel}
                      onChange={(e) => setCtaLabel(e.target.value)}
                      className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#10264A] mb-1">
                      Accent Color
                    </label>
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="w-full h-9 rounded-[10px] border border-[#D8E2EE] p-1"
                    />
                  </div>
                </div>
              </div>

              {/* Live Responsive Preview */}
              <div className="lg:col-span-8 bg-white border border-[#E1E6EC] rounded-[16px] p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[#E1E6EC] pb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#526477]">
                    Live Section Preview
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDevice("desktop")}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        device === "desktop" ? "bg-[#F1F6FB] text-[#2463A6]" : "text-[#526477]"
                      }`}
                      title="Desktop"
                    >
                      <Monitor className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDevice("tablet")}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        device === "tablet" ? "bg-[#F1F6FB] text-[#2463A6]" : "text-[#526477]"
                      }`}
                      title="Tablet"
                    >
                      <Tablet className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDevice("mobile")}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        device === "mobile" ? "bg-[#F1F6FB] text-[#2463A6]" : "text-[#526477]"
                      }`}
                      title="Mobile"
                    >
                      <Smartphone className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="bg-[#FAF9F6] p-6 rounded-[14px] border border-[#E1E6EC] flex justify-center">
                  <div
                    className={`${previewWidth} transition-all bg-white border border-[#E1E6EC] rounded-[14px] p-8 space-y-4 shadow-xs`}
                  >
                    <span
                      className="inline-block text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full text-white"
                      style={{ backgroundColor: accentColor }}
                    >
                      VLearnin Academy
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-bold text-[#10264A]">{headline}</h2>
                    <p className="text-sm text-[#526477] leading-relaxed">{subtext}</p>
                    <button
                      type="button"
                      className="px-5 py-2.5 rounded-[12px] text-white text-xs font-semibold"
                      style={{ backgroundColor: accentColor }}
                    >
                      {ctaLabel}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {mode === "manual" && (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-3">
              <p className="text-xs font-bold text-[#10264A]">
                Manual Content JSON ({pageKey})
              </p>
              <textarea
                rows={14}
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                className="w-full p-4 rounded-[12px] border border-[#D8E2EE] font-mono text-xs bg-[#FAF9F6]"
              />
            </div>
          )}

          {mode === "media" && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddMedia}
                className="bg-white border border-[#E1E6EC] rounded-[16px] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
              >
                <input
                  required
                  placeholder="Asset File Name"
                  value={newMedia.fileName}
                  onChange={(e) => setNewMedia({ ...newMedia, fileName: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
                />
                <input
                  required
                  placeholder="Image / Media URL"
                  value={newMedia.publicUrl}
                  onChange={(e) => setNewMedia({ ...newMedia, publicUrl: e.target.value })}
                  className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs sm:col-span-2"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#C49A59]" />
                  <span>Add Media</span>
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {media.map((m) => (
                  <div
                    key={m.id}
                    className="bg-white border border-[#E1E6EC] rounded-[14px] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#10264A] truncate">{m.fileName}</p>
                      <p className="text-[11px] text-[#526477] truncate">{m.publicUrl}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteMedia(m.id)}
                      className="p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {mode === "history" && (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] divide-y divide-[#E1E6EC]">
              {versions.length === 0 ? (
                <p className="p-6 text-sm text-[#526477]">No published versions yet.</p>
              ) : (
                versions.map((v) => (
                  <div key={v.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <p className="font-bold text-[#10264A]">
                        {v.versionCode} · {v.summary}
                      </p>
                      <p className="text-[#526477]">
                        Published by {v.publishedByName || "Admin"} on{" "}
                        {new Date(v.createdAt).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRestoreVersion(v.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D8E2EE] text-[#2463A6] hover:bg-[#F1F6FB] font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
