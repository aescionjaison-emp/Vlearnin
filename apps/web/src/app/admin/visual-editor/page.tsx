"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Code2,
  Copy,
  Eye,
  EyeOff,
  History,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Monitor,
  MousePointer,
  Palette,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Trash2,
  Undo2,
  Upload,
} from "lucide-react";
import { adminFetch, getAdminSession } from "@/lib/admin-auth";
import {
  DEFAULT_SITE_CONTENT,
  loadDraftSiteContent,
  loadSiteVersions,
  publishSiteContentWithVersion,
  saveDraftSiteContent,
  setValueByPath,
  SiteContent,
  VisualBlock,
} from "@/lib/site-content";
import { COMPONENT_LIBRARY, EDITOR_PAGES_REGISTRY } from "@/lib/editor-registry";
import { shouldUseDemoMode } from "@/lib/demo-store";
import { uploadAssetToCloudStorage } from "@/lib/firebase-sync";
import { saveVideoToIdb } from "@/lib/media-idb";

export default function AdminVisualEditorPage() {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const [authorized, setAuthorized] = useState(false);
  const [activePage, setActivePage] = useState("/");
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [selectMode, setSelectMode] = useState(true);
  const [leftTab, setLeftTab] = useState<"pages" | "layers" | "components" | "media" | "styles" | "history">("pages");
  const [rightTab, setRightTab] = useState<"content" | "typography" | "design" | "effects">("content");

  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [history, setHistory] = useState<SiteContent[]>([]);
  const [redoStack, setRedoStack] = useState<SiteContent[]>([]);
  const [selectedEl, setSelectedEl] = useState<any>(null);
  const [media, setMedia] = useState<any[]>([]);
  const [versions, setVersions] = useState<any[]>([]);
  const [draftDirty, setDraftDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string>("");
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
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("page");
      if (p) setActivePage(p.endsWith("/") ? p : `${p}/`);
    }
    setContent(loadDraftSiteContent());
    setVersions(loadSiteVersions());
    adminFetch<{ media: any[] }>("/admin/media").then((r) => setMedia(r.media || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === "VLEARNIN_ELEMENT_SELECTED") {
        setSelectedEl(event.data.payload);
      } else if (event.data?.type === "VLEARNIN_TEXT_CHANGED" && event.data.path) {
        setContent((prev) => {
          const next = setValueByPath(prev, event.data.path, event.data.value);
          saveDraftSiteContent(next);
          return next;
        });
        setDraftDirty(true);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const postToFrame = (msg: any) => {
    iframeRef.current?.contentWindow?.postMessage(msg, window.location.origin);
  };

  const applyDraftChange = (next: SiteContent) => {
    setHistory((h) => [...h.slice(-24), content]);
    setRedoStack([]);
    setContent(next);
    setDraftDirty(true);
    saveDraftSiteContent(next);
    postToFrame({ type: "VLEARNIN_APPLY_CONTENT", content: next });
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setRedoStack((r) => [content, ...r]);
    setHistory((h) => h.slice(0, -1));
    setContent(prev);
    saveDraftSiteContent(prev);
    postToFrame({ type: "VLEARNIN_APPLY_CONTENT", content: prev });
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[0];
    setHistory((h) => [...h, content]);
    setRedoStack((r) => r.slice(1));
    setContent(next);
    saveDraftSiteContent(next);
    postToFrame({ type: "VLEARNIN_APPLY_CONTENT", content: next });
  };

  const handleSaveDraft = () => {
    saveDraftSiteContent(content);
    setDraftDirty(false);
    setLastSavedAt(new Date().toLocaleTimeString());
    setFeedback("Draft saved (public website remains unchanged until Publish).");
  };

  const handlePublish = async () => {
    const res = await publishSiteContentWithVersion(content, `Visual Publish (${activePage})`);
    setVersions(loadSiteVersions());
    setDraftDirty(false);
    setLastSavedAt(new Date().toLocaleTimeString());
    setFeedback(
      res.remoteSynced
        ? "Published live to Firestore & public website!"
        : "Published live to public website!",
    );
  };

  const pageBlocks: VisualBlock[] = content.customBlocks?.[activePage] || [];
  const selectedBlock = selectedEl?.blockId
    ? pageBlocks.find((b) => b.id === selectedEl.blockId) || null
    : null;

  const updateBlock = (blockId: string, updater: (b: VisualBlock) => VisualBlock) => {
    const nextBlocks = pageBlocks.map((b) => (b.id === blockId ? updater(b) : b));
    applyDraftChange({
      ...content,
      customBlocks: { ...(content.customBlocks || {}), [activePage]: nextBlocks },
    });
  };

  const addComponentToPage = (compType: string) => {
    const def = COMPONENT_LIBRARY.find((c) => c.type === compType);
    if (!def) return;
    const blk = def.defaultBlock();
    const nextBlocks = [...pageBlocks, blk];
    applyDraftChange({
      ...content,
      customBlocks: { ...(content.customBlocks || {}), [activePage]: nextBlocks },
    });
    setSelectedEl({ blockId: blk.id, path: `customBlocks.${activePage}.${blk.id}`, tagName: blk.type, styles: blk.style });
    setFeedback(`Added "${def.label}" to ${activePage}.`);
  };

  const moveBlock = (blockId: string, dir: -1 | 1) => {
    const idx = pageBlocks.findIndex((b) => b.id === blockId);
    if (idx < 0) return;
    const target = idx + dir;
    if (target < 0 || target >= pageBlocks.length) return;
    const next = [...pageBlocks];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    applyDraftChange({
      ...content,
      customBlocks: { ...(content.customBlocks || {}), [activePage]: next },
    });
  };

  const duplicateBlock = (blockId: string) => {
    const idx = pageBlocks.findIndex((b) => b.id === blockId);
    if (idx < 0) return;
    const copy: VisualBlock = {
      ...structuredClone(pageBlocks[idx]),
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    };
    const next = [...pageBlocks];
    next.splice(idx + 1, 0, copy);
    applyDraftChange({
      ...content,
      customBlocks: { ...(content.customBlocks || {}), [activePage]: next },
    });
  };

  const deleteBlock = (blockId: string) => {
    const next = pageBlocks.filter((b) => b.id !== blockId);
    applyDraftChange({
      ...content,
      customBlocks: { ...(content.customBlocks || {}), [activePage]: next },
    });
    setSelectedEl(null);
  };

  const updateElementOverride = (patch: {
    text?: string;
    href?: string;
    src?: string;
    alt?: string;
    style?: Record<string, string>;
    hidden?: boolean;
  }) => {
    postToFrame({ type: "VLEARNIN_UPDATE_SELECTED", ...patch });
    if (!selectedEl?.domSelector) return;
    const key = `${activePage}::${selectedEl.domSelector}`;
    const prevOv = content.elementOverrides?.[key] || {};
    applyDraftChange({
      ...content,
      elementOverrides: {
        ...(content.elementOverrides || {}),
        [key]: {
          ...prevOv,
          ...patch,
          style: { ...(prevOv.style || {}), ...(patch.style || {}) },
        },
      },
    });
  };

  const updateElementStyle = (key: string, value: string) => {
    if (selectedBlock) {
      updateBlock(selectedBlock.id, (b) => ({
        ...b,
        style: { ...(b.style || {}), [key]: value },
      }));
      return;
    }
    if (selectedEl?.path) {
      const prevStyles = content.elementStyles?.[selectedEl.path] || {};
      applyDraftChange({
        ...content,
        elementStyles: {
          ...(content.elementStyles || {}),
          [selectedEl.path]: { ...prevStyles, [key]: value },
        },
      });
    } else if (selectedEl?.domSelector) {
      updateElementOverride({ style: { [key]: value } });
    }
    postToFrame({ type: "VLEARNIN_APPLY_INLINE_STYLE", styles: { [key]: value } });
    setSelectedEl((prev: any) =>
      prev ? { ...prev, styles: { ...(prev.styles || {}), [key]: value } } : prev,
    );
  };

  const handleMediaUpload = async (file: File | null, applyToSelected = false) => {
    if (!file) return;
    setUploading(true);
    try {
      const cloudUrl = await uploadAssetToCloudStorage(file, "editor");
      let finalUrl = cloudUrl || "";
      if (!finalUrl && shouldUseDemoMode()) {
        finalUrl = file.type.startsWith("video/")
          ? await saveVideoToIdb(file)
          : await new Promise<string>((resolve) => {
              const r = new FileReader();
              r.onload = () => resolve(String(r.result || ""));
              r.readAsDataURL(file);
            });
      }
      const res = await adminFetch<{ asset: any }>("/media/admin/upload", {
        method: "POST",
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type || "image/jpeg",
          dataUrl: finalUrl,
          category: file.type.startsWith("video/") ? "video" : "image",
        }),
      });
      const uploadedUrl = res.asset?.publicUrl || finalUrl;
      if (res.asset) setMedia((prev) => [res.asset, ...prev]);
      if (applyToSelected && uploadedUrl) {
        if (selectedBlock) {
          updateBlock(selectedBlock.id, (b) => ({
            ...b,
            content: { ...b.content, src: uploadedUrl, image: uploadedUrl },
          }));
        } else if (selectedEl) {
          setSelectedEl((prev: any) => (prev ? { ...prev, src: uploadedUrl } : prev));
          updateElementOverride({ src: uploadedUrl, alt: file.name });
        }
      }
      setFeedback(`Uploaded "${file.name}" from folder.`);
    } catch {
      setFeedback("Media upload failed.");
    } finally {
      setUploading(false);
    }
  };

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#10264A] flex items-center justify-center text-white text-sm">
        Loading VLearnin Live Visual Website Editor...
      </div>
    );
  }

  const iframeWidth =
    device === "mobile" ? "390px" : device === "tablet" ? "768px" : "100%";

  return (
    <div className="h-screen flex flex-col bg-[#0F172A] text-white overflow-hidden">
      {/* Top Toolbar */}
      <header className="h-14 bg-[#10264A] border-b border-white/10 px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <a
            href="/admin/dashboard/"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold"
          >
            ← Admin Studio
          </a>
          <select
            value={activePage}
            onChange={(e) => {
              setActivePage(e.target.value);
              setSelectedEl(null);
            }}
            className="px-3 py-1.5 rounded-lg bg-[#17324D] border border-white/20 text-xs font-semibold text-white"
          >
            {EDITOR_PAGES_REGISTRY.map((p) => (
              <option key={p.route} value={p.route}>
                {p.group}: {p.label} ({p.route})
              </option>
            ))}
          </select>
        </div>

        {/* Viewport & Undo/Redo */}
        <div className="hidden md:flex items-center gap-1.5 bg-[#17324D] p-1 rounded-lg border border-white/10">
          <button
            type="button"
            onClick={() => setDevice("desktop")}
            className={`p-1.5 rounded cursor-pointer ${device === "desktop" ? "bg-[#2463A6]" : "text-white/70"}`}
            title="Desktop View"
          >
            <Monitor className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDevice("tablet")}
            className={`p-1.5 rounded cursor-pointer ${device === "tablet" ? "bg-[#2463A6]" : "text-white/70"}`}
            title="Tablet View"
          >
            <Tablet className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDevice("mobile")}
            className={`p-1.5 rounded cursor-pointer ${device === "mobile" ? "bg-[#2463A6]" : "text-white/70"}`}
            title="Mobile View"
          >
            <Smartphone className="w-4 h-4" />
          </button>
          <span className="w-px h-4 bg-white/15 mx-1" />
          <button type="button" onClick={handleUndo} disabled={history.length === 0} className="p-1.5 rounded hover:bg-white/10 disabled:opacity-30 cursor-pointer" title="Undo">
            <Undo2 className="w-4 h-4" />
          </button>
          <button type="button" onClick={handleRedo} disabled={redoStack.length === 0} className="p-1.5 rounded hover:bg-white/10 disabled:opacity-30 cursor-pointer" title="Redo">
            <Redo2 className="w-4 h-4" />
          </button>
          <span className="w-px h-4 bg-white/15 mx-1" />
          <button
            type="button"
            onClick={() => {
              const next = !selectMode;
              setSelectMode(next);
              postToFrame({ type: "VLEARNIN_SET_SELECT_MODE", enabled: next });
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${selectMode ? "bg-[#C49A59] text-[#10264A]" : "text-white/80"}`}
          >
            {selectMode ? <MousePointer className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{selectMode ? "Edit Mode" : "Preview Mode"}</span>
          </button>
        </div>

        {/* Save Draft / Publish / Manual Switch */}
        <div className="flex items-center gap-2">
          {draftDirty && (
            <span className="hidden lg:inline-block px-2 py-0.5 rounded bg-[#FFFBEB] text-[#B45309] text-[10px] font-bold">
              Unsaved Draft
            </span>
          )}
          {lastSavedAt && !draftDirty && (
            <span className="hidden lg:inline-block text-[10px] text-white/60">
              Saved {lastSavedAt}
            </span>
          )}
          <a
            href="/admin/manual-editor/"
            className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Manual Editor</span>
          </a>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#17324D] border border-white/20 hover:bg-white/10 text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#C49A59]" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            onClick={handlePublish}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-xs font-bold cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Publish Changes</span>
          </button>
        </div>
      </header>

      {feedback && (
        <div className="bg-[#15803D] text-white text-xs px-4 py-1.5 flex items-center justify-between shrink-0">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback("")} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Main 3-Pane Studio */}
      <div className="flex-1 flex min-h-0">
        {/* Left Sidebar */}
        <aside className="w-72 bg-[#17324D] border-r border-white/10 flex flex-col shrink-0">
          <div className="grid grid-cols-6 border-b border-white/10 text-[10px] font-semibold">
            {[
              { id: "pages", label: "Pages", icon: LayoutGrid },
              { id: "layers", label: "Layers", icon: Layers },
              { id: "components", label: "Blocks", icon: Plus },
              { id: "media", label: "Media", icon: ImageIcon },
              { id: "styles", label: "Styles", icon: Palette },
              { id: "history", label: "History", icon: History },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeftTab(t.id as any)}
                  className={`py-2.5 flex flex-col items-center gap-1 cursor-pointer ${leftTab === t.id ? "bg-[#10264A] text-[#C49A59]" : "text-white/70 hover:text-white"}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
            {leftTab === "pages" &&
              EDITOR_PAGES_REGISTRY.map((p) => (
                <button
                  key={p.route}
                  type="button"
                  onClick={() => {
                    setActivePage(p.route);
                    setSelectedEl(null);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg cursor-pointer ${activePage === p.route ? "bg-[#2463A6] text-white font-semibold" : "text-white/80 hover:bg-white/10"}`}
                >
                  <div>{p.label}</div>
                  <div className="text-[10px] text-white/50 font-mono">{p.route}</div>
                </button>
              ))}

            {leftTab === "layers" && (
              <div className="space-y-1.5">
                <p className="text-[10px] uppercase tracking-wider text-white/60 font-bold">Page Structure ({activePage})</p>
                {["Header & Navigation", "Hero Banner Section", "Course & Domain Sections", "Footer"].map((sec) => (
                  <div key={sec} className="px-3 py-2 rounded-lg bg-white/5 text-white/85">
                    {sec}
                  </div>
                ))}
                <p className="text-[10px] uppercase tracking-wider text-[#C49A59] font-bold pt-2">
                  Custom Added Blocks ({pageBlocks.length})
                </p>
                {pageBlocks.map((b, i) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedEl({ blockId: b.id, path: `customBlocks.${activePage}.${b.id}`, tagName: b.type, styles: b.style })}
                    className={`w-full text-left px-3 py-2 rounded-lg cursor-pointer ${selectedBlock?.id === b.id ? "bg-[#C49A59] text-[#10264A] font-bold" : "bg-white/10 text-white"}`}
                  >
                    {i + 1}. {b.type.toUpperCase()}
                  </button>
                ))}
              </div>
            )}

            {leftTab === "components" && (
              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-wider text-white/60 font-bold">Click to Add Component to Page</p>
                <div className="grid grid-cols-2 gap-2">
                  {COMPONENT_LIBRARY.map((comp) => (
                    <button
                      key={comp.type}
                      type="button"
                      onClick={() => addComponentToPage(comp.type)}
                      className="p-2.5 rounded-lg bg-white/10 hover:bg-[#2463A6] text-left space-y-1 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#C49A59]" />
                      <div className="font-semibold text-[11px]">{comp.label}</div>
                      <div className="text-[9px] text-white/60">{comp.category}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {leftTab === "media" && (
              <div className="space-y-3">
                <label className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#C49A59] text-[#10264A] font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? "Uploading..." : "Upload Image / Video"}</span>
                  <input type="file" accept="image/*,video/mp4,video/webm" className="hidden" onChange={(e) => handleMediaUpload(e.target.files?.[0] || null)} />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {media.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        if (selectedBlock) {
                          updateBlock(selectedBlock.id, (b) => ({
                            ...b,
                            content: { ...b.content, src: m.publicUrl, image: m.publicUrl },
                          }));
                        } else {
                          postToFrame({ type: "VLEARNIN_REPLACE_IMAGE", src: m.publicUrl, alt: m.altText });
                        }
                      }}
                      className="rounded-lg overflow-hidden border border-white/20 hover:border-[#C49A59] cursor-pointer"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.publicUrl} alt={m.altText || "Media"} className="w-full h-16 object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {leftTab === "styles" && (
              <div className="space-y-3">
                <p className="text-[10px] uppercase tracking-wider text-[#C49A59] font-bold">Global Design Settings</p>
                {[
                  { key: "primaryColor", label: "Primary Navy" },
                  { key: "secondaryColor", label: "Professional Blue" },
                  { key: "accentColor", label: "Muted Gold Accent" },
                  { key: "backgroundColor", label: "Page Background" },
                ].map((c) => (
                  <div key={c.key} className="flex items-center justify-between">
                    <span>{c.label}</span>
                    <input
                      type="color"
                      value={(content.globalStyles as any)?.[c.key] || "#10264A"}
                      onChange={(e) =>
                        applyDraftChange({
                          ...content,
                          globalStyles: { ...(content.globalStyles as any), [c.key]: e.target.value },
                        })
                      }
                      className="w-8 h-7 rounded cursor-pointer bg-transparent"
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-[11px] mb-1">Heading Font</label>
                  <select
                    value={content.globalStyles?.headingFont || "Manrope"}
                    onChange={(e) =>
                      applyDraftChange({
                        ...content,
                        globalStyles: { ...(content.globalStyles as any), headingFont: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-[#10264A] border border-white/20 text-xs"
                  >
                    <option value="Manrope">Manrope</option>
                    <option value="DM Sans">DM Sans</option>
                    <option value="Inter">Inter</option>
                    <option value="Georgia">Georgia</option>
                  </select>
                </div>
              </div>
            )}

            {leftTab === "history" && (
              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-wider text-white/60 font-bold">Published Versions</p>
                {versions.length === 0 ? (
                  <p className="text-white/60">No published snapshots yet.</p>
                ) : (
                  versions.map((v) => (
                    <div key={v.id} className="p-2.5 rounded-lg bg-white/10 space-y-1.5">
                      <div className="font-semibold">{v.label}</div>
                      <button
                        type="button"
                        onClick={() => {
                          applyDraftChange(v.content);
                          setFeedback(`Restored "${v.label}" into draft.`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#C49A59] text-[#10264A] text-[10px] font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Restore Version
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </aside>

        {/* Centre Live Website Canvas */}
        <main className="flex-1 bg-[#1E293B] flex flex-col items-center p-4 overflow-auto">
          {selectedEl && (
            <div className="mb-2 bg-[#10264A] border border-[#C49A59]/50 rounded-full px-4 py-1.5 flex items-center gap-2 text-xs shadow-lg">
              <span className="font-mono text-[#C49A59] font-bold">
                {selectedBlock ? selectedBlock.type.toUpperCase() : selectedEl.tagName}
              </span>
              {selectedBlock && (
                <>
                  <button type="button" onClick={() => moveBlock(selectedBlock.id, -1)} className="p-1 hover:bg-white/10 rounded cursor-pointer" title="Move Up">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => moveBlock(selectedBlock.id, 1)} className="p-1 hover:bg-white/10 rounded cursor-pointer" title="Move Down">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => duplicateBlock(selectedBlock.id)} className="p-1 hover:bg-white/10 rounded cursor-pointer" title="Duplicate">
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => deleteBlock(selectedBlock.id)} className="p-1 hover:bg-[#FEF2F2]/20 text-red-400 rounded cursor-pointer" title="Delete">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              {selectedEl.path && !selectedBlock && (
                <button
                  type="button"
                  onClick={() => {
                    const hidden = content.hiddenPaths || [];
                    const nextHidden = hidden.includes(selectedEl.path)
                      ? hidden.filter((p) => p !== selectedEl.path)
                      : [...hidden, selectedEl.path];
                    applyDraftChange({ ...content, hiddenPaths: nextHidden });
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 cursor-pointer"
                >
                  <EyeOff className="w-3 h-3" /> Toggle Hide
                </button>
              )}
            </div>
          )}

          <div
            className="bg-white rounded-[12px] overflow-hidden shadow-2xl border border-white/20 transition-all flex-1 w-full"
            style={{ maxWidth: iframeWidth }}
          >
            <iframe
              ref={iframeRef}
              key={activePage}
              src={`${activePage}?vlearnin_editor=1`}
              title="VLearnin Live Website Preview"
              className="w-full h-full border-0"
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="text-white/60">Quick Add to Page:</span>
            {["heading", "text", "feature-card", "discount-banner", "image", "button"].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => addComponentToPage(t)}
                className="px-2.5 py-1 rounded bg-white/10 hover:bg-[#2463A6] text-white font-semibold cursor-pointer"
              >
                + {t}
              </button>
            ))}
          </div>
        </main>

        {/* Right Properties Panel */}
        <aside className="w-80 bg-[#17324D] border-l border-white/10 flex flex-col shrink-0">
          <div className="grid grid-cols-4 border-b border-white/10 text-[10px] font-semibold">
            {[
              { id: "content", label: "Content" },
              { id: "typography", label: "Type" },
              { id: "design", label: "Design" },
              { id: "effects", label: "Motion" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRightTab(t.id as any)}
                className={`py-2.5 cursor-pointer ${rightTab === t.id ? "bg-[#10264A] text-[#C49A59]" : "text-white/70 hover:text-white"}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {!selectedEl ? (
              <p className="text-white/65 leading-relaxed">
                Click any heading, paragraph, button, image, card, or added block in the live website preview to edit its content, typography, background, layout, and animations.
              </p>
            ) : (
              <>
                {rightTab === "content" && (
                  <div className="space-y-3">
                    {selectedBlock ? (
                      <>
                        {Object.entries(selectedBlock.content || {}).map(([k, val]) =>
                          typeof val === "string" ? (
                            <div key={k}>
                              <label className="block text-[11px] uppercase text-white/60 mb-1">{k}</label>
                              <textarea
                                rows={val.length > 60 ? 3 : 1}
                                value={val}
                                onChange={(e) =>
                                  updateBlock(selectedBlock.id, (b) => ({
                                    ...b,
                                    content: { ...b.content, [k]: e.target.value },
                                  }))
                                }
                                className="w-full px-3 py-2 rounded-lg bg-[#10264A] border border-white/20 text-xs text-white"
                              />
                            </div>
                          ) : null,
                        )}
                        {(selectedBlock.type === "image" || selectedBlock.type === "video" || selectedBlock.type === "feature-card") && (
                          <div className="pt-2 border-t border-white/10 space-y-2">
                            <p className="text-[11px] uppercase text-[#C49A59] font-bold">Upload From Folder</p>
                            <label className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-[#C49A59] text-[#10264A] font-bold cursor-pointer">
                              <Upload className="w-3.5 h-3.5" />
                              <span>{uploading ? "Uploading..." : selectedBlock.type === "video" ? "Upload Video from Folder" : "Upload Image from Folder"}</span>
                              <input
                                type="file"
                                accept={selectedBlock.type === "video" ? "video/mp4,video/webm" : "image/*"}
                                className="hidden"
                                onChange={(e) => handleMediaUpload(e.target.files?.[0] || null, true)}
                              />
                            </label>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <div>
                          <label className="block text-[11px] uppercase text-[#C49A59] mb-1">
                            {selectedEl.tagName === "a" || selectedEl.tagName === "button"
                              ? "Button / Link Text"
                              : selectedEl.path
                                ? `Text (${selectedEl.path})`
                                : `Element Text (${selectedEl.tagName})`}
                          </label>
                          <textarea
                            rows={3}
                            value={selectedEl.text || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSelectedEl({ ...selectedEl, text: val });
                              if (selectedEl.path) {
                                applyDraftChange(setValueByPath(content, selectedEl.path, val));
                              } else {
                                updateElementOverride({ text: val });
                              }
                            }}
                            className="w-full px-3 py-2 rounded-lg bg-[#10264A] border border-white/20 text-xs text-white"
                          />
                        </div>

                        {(selectedEl.tagName === "a" || selectedEl.href) && (
                          <div>
                            <label className="block text-[11px] uppercase text-white/60 mb-1">Button / Link URL</label>
                            <input
                              value={selectedEl.href || ""}
                              onChange={(e) => {
                                const href = e.target.value;
                                setSelectedEl({ ...selectedEl, href });
                                updateElementOverride({ href });
                              }}
                              className="w-full px-3 py-2 rounded-lg bg-[#10264A] border border-white/20 text-xs text-white font-mono"
                            />
                          </div>
                        )}

                        <div className="pt-2 border-t border-white/10 space-y-2">
                          <label className="block text-[11px] uppercase text-white/60">Image / Video URL</label>
                          <input
                            placeholder="https://... or /images/..."
                            value={selectedEl.src || ""}
                            onChange={(e) => {
                              const src = e.target.value;
                              setSelectedEl({ ...selectedEl, src });
                              updateElementOverride({ src });
                            }}
                            className="w-full px-3 py-2 rounded-lg bg-[#10264A] border border-white/20 text-xs text-white"
                          />
                          <div className="grid grid-cols-1 gap-2 pt-1">
                            <label className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-[#C49A59] text-[#10264A] font-bold cursor-pointer">
                              <Upload className="w-3.5 h-3.5" />
                              <span>{uploading ? "Uploading..." : "Upload Image from Folder"}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handleMediaUpload(e.target.files?.[0] || null, true)}
                              />
                            </label>
                            <label className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer">
                              <Upload className="w-3.5 h-3.5 text-[#C49A59]" />
                              <span>{uploading ? "Uploading..." : "Upload Video from Folder"}</span>
                              <input
                                type="file"
                                accept="video/mp4,video/webm"
                                className="hidden"
                                onChange={(e) => handleMediaUpload(e.target.files?.[0] || null, true)}
                              />
                            </label>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {rightTab === "typography" && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] text-white/70 mb-1">Text Colour</label>
                      <input
                        type="color"
                        value={selectedEl.styles?.color || "#10264A"}
                        onChange={(e) => updateElementStyle("color", e.target.value)}
                        className="w-full h-9 rounded cursor-pointer bg-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-white/70 mb-1">Font Family</label>
                      <select
                        onChange={(e) => updateElementStyle("fontFamily", e.target.value)}
                        className="w-full px-3 py-2 rounded bg-[#10264A] border border-white/20 text-xs"
                      >
                        <option value="Manrope, sans-serif">Manrope</option>
                        <option value="DM Sans, sans-serif">DM Sans</option>
                        <option value="Georgia, serif">Georgia</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-white/70 mb-1">Font Size (e.g. 32px)</label>
                      <input
                        defaultValue={selectedEl.styles?.fontSize || "16px"}
                        onBlur={(e) => updateElementStyle("fontSize", e.target.value)}
                        className="w-full px-3 py-2 rounded bg-[#10264A] border border-white/20 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-white/70 mb-1">Alignment</label>
                      <div className="grid grid-cols-3 gap-1">
                        {["left", "center", "right"].map((a) => (
                          <button
                            key={a}
                            type="button"
                            onClick={() => updateElementStyle("textAlign", a)}
                            className="py-1.5 rounded bg-white/10 hover:bg-[#2463A6] capitalize cursor-pointer"
                          >
                            {a}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {rightTab === "design" && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] text-white/70 mb-1">Background Colour</label>
                      <input
                        type="color"
                        onChange={(e) => updateElementStyle("backgroundColor", e.target.value)}
                        className="w-full h-9 rounded cursor-pointer bg-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-white/70 mb-1">Border Radius (e.g. 16px)</label>
                      <input
                        defaultValue={selectedEl.styles?.borderRadius || "12px"}
                        onBlur={(e) => updateElementStyle("borderRadius", e.target.value)}
                        className="w-full px-3 py-2 rounded bg-[#10264A] border border-white/20 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-white/70 mb-1">Padding (e.g. 24px)</label>
                      <input
                        defaultValue={selectedEl.styles?.padding || "16px"}
                        onBlur={(e) => updateElementStyle("padding", e.target.value)}
                        className="w-full px-3 py-2 rounded bg-[#10264A] border border-white/20 text-xs"
                      />
                    </div>
                  </div>
                )}

                {rightTab === "effects" && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] text-white/70 mb-1">Animation Preset</label>
                      <select
                        value={selectedBlock?.animation || "fade-in"}
                        onChange={(e) => {
                          if (selectedBlock) {
                            updateBlock(selectedBlock.id, (b) => ({ ...b, animation: e.target.value }));
                          }
                        }}
                        className="w-full px-3 py-2 rounded bg-[#10264A] border border-white/20 text-xs"
                      >
                        <option value="fade-in">Fade In</option>
                        <option value="slide-up">Slide Up</option>
                        <option value="slide-down">Slide Down</option>
                        <option value="scale">Scale Reveal</option>
                        <option value="none">None</option>
                      </select>
                    </div>
                    {selectedBlock && (
                      <div>
                        <label className="block text-[11px] text-white/70 mb-1">Responsive Visibility</label>
                        {["desktop", "tablet", "mobile"].map((dev) => {
                          const hidden = (selectedBlock.hiddenOn || []).includes(dev);
                          return (
                            <label key={dev} className="flex items-center gap-2 py-1 capitalize">
                              <input
                                type="checkbox"
                                checked={hidden}
                                onChange={(e) => {
                                  const prev = selectedBlock.hiddenOn || [];
                                  const next = e.target.checked
                                    ? [...prev, dev]
                                    : prev.filter((d) => d !== dev);
                                  updateBlock(selectedBlock.id, (b) => ({ ...b, hiddenOn: next }));
                                }}
                              />
                              <span>Hide on {dev}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
