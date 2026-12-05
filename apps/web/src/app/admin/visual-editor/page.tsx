"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "@/components/SafeLink";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  History,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Monitor,
  MousePointer,
  Palette,
  Redo2,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Upload,
  Undo2,
  X,
} from "lucide-react";
import { adminFetch, getAdminSession } from "@/lib/admin-auth";
import {
  DEFAULT_SITE_CONTENT,
  loadLocalSiteContent,
  persistSiteContent,
  setValueByPath,
  SiteContent,
} from "@/lib/site-content";

const PUBLIC_PAGES = [
  { label: "Home", path: "/" },
  { label: "About Us", path: "/about" },
  { label: "All Programmes", path: "/courses" },
  { label: "Career Combos", path: "/career-combos" },
  { label: "Placement Assistance", path: "/placement-assistance" },
  { label: "Academic Partnerships", path: "/academic-partnerships" },
  { label: "Contact", path: "/contact" },
  { label: "Verify Certificate", path: "/verify-certificate" },
  { label: "Hire From VLearnin", path: "/hire-from-vlearnin" },
];

export default function AdminVisualEditorPage() {
  const router = useRouter();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const [authorized, setAuthorized] = useState(false);
  const [activePage, setActivePage] = useState("/");
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [zoom, setZoom] = useState<number>(100);
  const [selectMode, setSelectMode] = useState(true);
  const [leftTab, setLeftTab] = useState<"pages" | "layers" | "media" | "styles" | "history">("pages");

  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [history, setHistory] = useState<SiteContent[]>([]);
  const [redoStack, setRedoStack] = useState<SiteContent[]>([]);
  const [selectedEl, setSelectedEl] = useState<any>(null);
  const [media, setMedia] = useState<any[]>([]);
  const [versions, setVersions] = useState<any[]>([]);
  const [feedback, setFeedback] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    getAdminSession().then((u) => {
      if (!u) {
        window.location.replace("/admin/login/");
        return;
      }
      setAuthorized(true);
    });
    setContent(loadLocalSiteContent());
    adminFetch<{ media: any[] }>("/admin/media").then((r) => setMedia(r.media || [])).catch(() => {});
    adminFetch<{ versions: any[] }>("/admin/editor/pages").then((r) => setVersions(r.versions || [])).catch(() => {});
  }, [router]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === "VLEARNIN_ELEMENT_SELECTED") {
        setSelectedEl(event.data.payload);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const pushContent = (next: SiteContent) => {
    setHistory((prev) => [...prev.slice(-25), content]);
    setRedoStack([]);
    setContent(next);
    iframeRef.current?.contentWindow?.postMessage(
      { type: "VLEARNIN_APPLY_CONTENT", content: next },
      window.location.origin,
    );
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setRedoStack((r) => [...r, content]);
    setHistory((h) => h.slice(0, -1));
    setContent(prev);
    iframeRef.current?.contentWindow?.postMessage(
      { type: "VLEARNIN_APPLY_CONTENT", content: prev },
      window.location.origin,
    );
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setHistory((h) => [...h, content]);
    setRedoStack((r) => r.slice(0, -1));
    setContent(next);
    iframeRef.current?.contentWindow?.postMessage(
      { type: "VLEARNIN_APPLY_CONTENT", content: next },
      window.location.origin,
    );
  };

  const toggleSelectMode = (enabled: boolean) => {
    setSelectMode(enabled);
    iframeRef.current?.contentWindow?.postMessage(
      { type: "VLEARNIN_SET_SELECT_MODE", enabled },
      window.location.origin,
    );
  };

  const handleSaveDraft = async () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("vlearnin_site_content_draft", JSON.stringify(content));
    }
    try {
      await adminFetch("/admin/editor/draft", {
        method: "PUT",
        body: JSON.stringify({ pageKey: "site_content", contentJson: content }),
      });
    } catch {
      // local draft saved
    }
    setFeedback("Draft saved (synchronized with Manual Website Editor).");
  };

  const handlePublish = async () => {
    await persistSiteContent(content);
    try {
      await adminFetch("/admin/editor/publish", {
        method: "POST",
        body: JSON.stringify({
          pageKey: "site_content",
          key: "site_content",
          section: "global",
          content,
          summary: `Published ${activePage} changes from Visual Editor`,
        }),
      });
      const r = await adminFetch<{ versions: any[] }>("/admin/editor/pages");
      setVersions(r.versions || []);
    } catch {
      // published locally
    }
    setFeedback("Published live to VLearnin website!");
  };

  const handleUploadImage = async (file: File | null) => {
    if (!file) return;
    setUploading(true);
    try {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let bin = "";
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      const res = await adminFetch<{ asset: { publicUrl: string } }>("/media/admin/upload", {
        method: "POST",
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type || "image/jpeg",
          base64: btoa(bin),
        }),
      });
      if (selectedEl?.path) {
        pushContent(setValueByPath(content, selectedEl.path, res.asset.publicUrl));
      }
      iframeRef.current?.contentWindow?.postMessage(
        { type: "VLEARNIN_REPLACE_IMAGE", src: res.asset.publicUrl },
        window.location.origin,
      );
      setSelectedEl((prev: any) => (prev ? { ...prev, src: res.asset.publicUrl } : prev));
      setFeedback(`Uploaded & applied ${file.name}`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  if (!authorized) return <div className="min-h-screen bg-[#FAF9F6]" />;

  const frameWidth =
    device === "mobile" ? "390px" : device === "tablet" ? "820px" : "100%";

  return (
    <div className="h-screen flex flex-col bg-[#F7F8FA] text-[#10264A] overflow-hidden">
      {/* Top Webflow/Framer Toolbar */}
      <header className="h-14 bg-white border-b border-[#E1E6EC] px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/dashboard"
            className="px-3 py-1.5 rounded-lg border border-[#E1E6EC] text-xs font-semibold text-[#10264A] hover:bg-[#FAF9F6]"
          >
            â† Exit Editor
          </Link>
          <select
            value={activePage}
            onChange={(e) => {
              setSelectedEl(null);
              setActivePage(e.target.value);
            }}
            className="px-3 py-1.5 rounded-lg border border-[#D8E2EE] text-xs font-semibold bg-white"
          >
            {PUBLIC_PAGES.map((p) => (
              <option key={p.path} value={p.path}>
                {p.label} ({p.path})
              </option>
            ))}
          </select>
        </div>

        {/* Viewport & Mode */}
        <div className="hidden md:flex items-center gap-1.5 bg-[#FAF9F6] border border-[#E1E6EC] rounded-lg p-1">
          <button
            type="button"
            onClick={() => setDevice("desktop")}
            className={`p-1.5 rounded cursor-pointer ${device === "desktop" ? "bg-white shadow-xs text-[#2463A6]" : "text-[#526477]"}`}
            title="Desktop"
          >
            <Monitor className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDevice("tablet")}
            className={`p-1.5 rounded cursor-pointer ${device === "tablet" ? "bg-white shadow-xs text-[#2463A6]" : "text-[#526477]"}`}
            title="Tablet"
          >
            <Tablet className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDevice("mobile")}
            className={`p-1.5 rounded cursor-pointer ${device === "mobile" ? "bg-white shadow-xs text-[#2463A6]" : "text-[#526477]"}`}
            title="Mobile"
          >
            <Smartphone className="w-4 h-4" />
          </button>
          <span className="text-[#E1E6EC] mx-1">|</span>
          <button
            type="button"
            onClick={() => setZoom(zoom === 100 ? 75 : 100)}
            className="px-2 py-1 text-[11px] font-mono font-semibold text-[#526477] cursor-pointer"
          >
            {zoom}%
          </button>
          <span className="text-[#E1E6EC] mx-1">|</span>
          <button
            type="button"
            onClick={() => toggleSelectMode(true)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
              selectMode ? "bg-[#2463A6] text-white" : "text-[#526477]"
            }`}
          >
            <MousePointer className="w-3.5 h-3.5" /> Select
          </button>
          <button
            type="button"
            onClick={() => toggleSelectMode(false)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
              !selectMode ? "bg-[#17324D] text-white" : "text-[#526477]"
            }`}
          >
            <Eye className="w-3.5 h-3.5" /> Preview
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="p-1.5 rounded-lg border border-[#E1E6EC] disabled:opacity-40 cursor-pointer"
            title="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="p-1.5 rounded-lg border border-[#E1E6EC] disabled:opacity-40 cursor-pointer"
            title="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <Link
            href="/admin/manual-editor"
            className="hidden sm:inline-flex px-3 py-1.5 rounded-lg border border-[#D8E2EE] text-xs font-semibold text-[#2463A6] hover:bg-[#F1F6FB]"
          >
            Manual Editor
          </Link>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8E2EE] text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#2463A6]" /> Save Draft
          </button>
          <button
            type="button"
            onClick={handlePublish}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#2463A6] hover:bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Publish
          </button>
        </div>
      </header>

      {feedback && (
        <div className="bg-[#ECFDF3] border-b border-[#BBF7D0] px-4 py-2 text-xs font-semibold text-[#15803D] flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback("")} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 3-Pane Studio Workspace */}
      <div className="flex-1 flex min-h-0">
        {/* Left Panel */}
        <aside className="w-64 bg-white border-r border-[#E1E6EC] flex flex-col shrink-0">
          <div className="grid grid-cols-5 border-b border-[#E1E6EC] p-1 gap-1">
            {[
              { id: "pages", icon: LayoutTemplate, label: "Pages" },
              { id: "layers", icon: Layers, label: "Sections" },
              { id: "media", icon: ImageIcon, label: "Media" },
              { id: "styles", icon: Palette, label: "Styles" },
              { id: "history", icon: History, label: "History" },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeftTab(t.id as any)}
                  title={t.label}
                  className={`py-2 rounded flex items-center justify-center cursor-pointer ${
                    leftTab === t.id ? "bg-[#F1F6FB] text-[#2463A6]" : "text-[#526477]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
            {leftTab === "pages" && (
              <div className="space-y-1">
                <p className="font-bold uppercase tracking-wider text-[10px] text-[#718096] mb-2">
                  Website Pages
                </p>
                {PUBLIC_PAGES.map((p) => (
                  <button
                    key={p.path}
                    type="button"
                    onClick={() => setActivePage(p.path)}
                    className={`w-full text-left px-3 py-2 rounded-lg font-medium cursor-pointer ${
                      activePage === p.path
                        ? "bg-[#F1F6FB] text-[#2463A6] font-semibold"
                        : "text-[#526477] hover:bg-[#FAF9F6]"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}

            {leftTab === "layers" && (
              <div className="space-y-2">
                <p className="font-bold uppercase tracking-wider text-[10px] text-[#718096]">
                  Editable Sections
                </p>
                {[
                  { label: "Brand Header & Utility Bar", path: "header.ctaLabel" },
                  { label: "Hero Campaign Slides", path: "heroBanners.0.headlineWhite" },
                  { label: "Welcome to VLearnin Intro", path: "brandIntro.heading" },
                  { label: "Domains Section", path: "domainsSection.heading" },
                  { label: "Footer & Contact Info", path: "brand.address" },
                ].map((sec) => (
                  <button
                    key={sec.path}
                    type="button"
                    onClick={() =>
                      setSelectedEl({
                        path: sec.path,
                        tagName: "section-field",
                        text: "",
                        styles: {},
                      })
                    }
                    className="w-full text-left px-3 py-2 rounded-lg border border-[#E1E6EC] hover:border-[#2463A6] text-[#10264A] font-medium cursor-pointer"
                  >
                    {sec.label}
                  </button>
                ))}
              </div>
            )}

            {leftTab === "media" && (
              <div className="space-y-3">
                <label className="w-full py-2 px-3 rounded-lg bg-[#17324D] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#C49A59]" />
                  <span>{uploading ? "Uploading..." : "Upload Image"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadImage(e.target.files?.[0] || null)}
                  />
                </label>
                <div className="space-y-2">
                  {["/images/hero-1.jpg", "/images/hero-2.jpg", "/images/hero-3.jpg", "/images/domain-analytics.jpg", ...media.map((m) => m.publicUrl)].map(
                    (url, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (selectedEl?.path) {
                            pushContent(setValueByPath(content, selectedEl.path, url));
                          }
                          iframeRef.current?.contentWindow?.postMessage(
                            { type: "VLEARNIN_REPLACE_IMAGE", src: url },
                            window.location.origin,
                          );
                        }}
                        className="w-full text-left p-2 rounded-lg border border-[#E1E6EC] hover:border-[#2463A6] truncate text-[11px] cursor-pointer"
                      >
                        {url}
                      </button>
                    ),
                  )}
                </div>
              </div>
            )}

            {leftTab === "styles" && (
              <div className="space-y-3">
                <p className="font-bold uppercase tracking-wider text-[10px] text-[#718096]">
                  Global VLearnin Theme
                </p>
                <div className="p-3 rounded-lg bg-[#FAF9F6] border border-[#E1E6EC] space-y-2">
                  <p className="font-semibold">Brand Name</p>
                  <input
                    value={content.brand.name}
                    onChange={(e) =>
                      pushContent(setValueByPath(content, "brand.name", e.target.value))
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#D8E2EE] bg-white"
                  />
                  <p className="font-semibold pt-1">Tagline</p>
                  <input
                    value={content.brand.tagline}
                    onChange={(e) =>
                      pushContent(setValueByPath(content, "brand.tagline", e.target.value))
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-[#D8E2EE] bg-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => pushContent(DEFAULT_SITE_CONTENT)}
                  className="w-full py-2 rounded-lg border border-[#D8E2EE] text-[#2463A6] font-semibold cursor-pointer"
                >
                  Restore Default VLearnin Theme
                </button>
              </div>
            )}

            {leftTab === "history" && (
              <div className="space-y-2">
                {versions.length === 0 ? (
                  <p className="text-[#526477]">No published versions yet.</p>
                ) : (
                  versions.map((v) => (
                    <div key={v.id} className="p-2.5 rounded-lg border border-[#E1E6EC] space-y-1">
                      <p className="font-bold">{v.versionCode}</p>
                      <p className="text-[11px] text-[#526477]">{v.summary}</p>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminFetch(`/admin/editor/restore/${v.id}`, { method: "POST" });
                          setFeedback(`Restored ${v.versionCode}`);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2463A6] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Restore
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </aside>

        {/* Center Live Website Iframe Canvas */}
        <main className="flex-1 bg-[#EAECEF] p-4 sm:p-6 overflow-auto flex justify-center">
          <div
            className="bg-white shadow-xl border border-[#D8E2EE] transition-all overflow-hidden"
            style={{
              width: frameWidth,
              height: "100%",
              transform: `scale(${zoom / 100})`,
              transformOrigin: "top center",
            }}
          >
            <iframe
              ref={iframeRef}
              title="VLearnin Live Website Editor Canvas"
              src={`${activePage}?vlearnin_editor=1`}
              className="w-full h-full border-0"
              onLoad={() => {
                iframeRef.current?.contentWindow?.postMessage(
                  { type: "VLEARNIN_APPLY_CONTENT", content },
                  window.location.origin,
                );
                iframeRef.current?.contentWindow?.postMessage(
                  { type: "VLEARNIN_SET_SELECT_MODE", enabled: selectMode },
                  window.location.origin,
                );
              }}
            />
          </div>
        </main>

        {/* Right Contextual Properties Inspector */}
        <aside className="w-72 bg-white border-l border-[#E1E6EC] p-4 overflow-y-auto space-y-4 shrink-0 text-xs">
          <div className="pb-3 border-b border-[#E1E6EC]">
            <h2 className="font-bold text-sm text-[#10264A]">Element Properties</h2>
            <p className="text-[11px] text-[#526477]">
              {selectedEl
                ? `Selected: <${selectedEl.tagName}>`
                : "Click any heading, text, button, or image on the live website."}
            </p>
          </div>

          {selectedEl && (
            <div className="space-y-4">
              {selectedEl.path && (
                <div className="p-2.5 rounded-lg bg-[#F1F6FB] border border-[#D8E2EE]">
                  <p className="text-[10px] font-bold uppercase text-[#2463A6]">Bound Content Key</p>
                  <p className="font-mono text-[11px] truncate">{selectedEl.path}</p>
                </div>
              )}

              {/* Text Editing */}
              {selectedEl.tagName !== "img" && (
                <div className="space-y-2">
                  <label className="block font-semibold">Text Content</label>
                  <textarea
                    rows={3}
                    value={selectedEl.text || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedEl({ ...selectedEl, text: val });
                      if (selectedEl.path) {
                        pushContent(setValueByPath(content, selectedEl.path, val));
                      }
                    }}
                    className="w-full p-2.5 rounded-lg border border-[#D8E2EE]"
                  />
                </div>
              )}

              {/* Image Editing */}
              {(selectedEl.tagName === "img" || selectedEl.src) && (
                <div className="space-y-2">
                  <label className="block font-semibold">Image Source URL</label>
                  <input
                    value={selectedEl.src || ""}
                    onChange={(e) => {
                      const src = e.target.value;
                      setSelectedEl({ ...selectedEl, src });
                      if (selectedEl.path) {
                        pushContent(setValueByPath(content, selectedEl.path, src));
                      }
                      iframeRef.current?.contentWindow?.postMessage(
                        { type: "VLEARNIN_REPLACE_IMAGE", src },
                        window.location.origin,
                      );
                    }}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#D8E2EE]"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8E2EE] font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#2463A6]" />
                    <span>Upload New Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadImage(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              )}

              {/* Typography & Colors */}
              <div className="space-y-2 pt-2 border-t border-[#E1E6EC]">
                <label className="block font-semibold">Typography &amp; Color</label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-[#526477]">Font Size</span>
                    <input
                      placeholder="e.g. 24px"
                      defaultValue={selectedEl.styles?.fontSize || ""}
                      onBlur={(e) =>
                        iframeRef.current?.contentWindow?.postMessage(
                          {
                            type: "VLEARNIN_APPLY_INLINE_STYLE",
                            styles: { fontSize: e.target.value },
                          },
                          window.location.origin,
                        )
                      }
                      className="w-full px-2 py-1.5 rounded border border-[#D8E2EE]"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-[#526477]">Text Color</span>
                    <input
                      type="color"
                      defaultValue="#10264A"
                      onChange={(e) =>
                        iframeRef.current?.contentWindow?.postMessage(
                          {
                            type: "VLEARNIN_APPLY_INLINE_STYLE",
                            styles: { color: e.target.value },
                          },
                          window.location.origin,
                        )
                      }
                      className="w-full h-8 rounded border border-[#D8E2EE]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
