"use client";

import React, { useEffect, useState } from "react";
import { Copy, Search, Trash2, Upload } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { SmartVideo } from "@/components/SmartVideo";
import { adminFetch } from "@/lib/admin-auth";
import { shouldUseDemoMode } from "@/lib/demo-store";
import { uploadAssetToCloudStorage } from "@/lib/firebase-sync";
import { saveVideoToIdb } from "@/lib/media-idb";

export default function AdminMediaLibraryPage() {
  const [media, setMedia] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    const res = await adminFetch<{ media: any[] }>("/admin/media");
    setMedia(res.media || []);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleUpload = async (file: File | null) => {
    if (!file) return;
    setUploading(true);
    try {
      const cloudUrl = await uploadAssetToCloudStorage(file, "library");
      let finalUrl = cloudUrl || "";
      if (!finalUrl && shouldUseDemoMode()) {
        if (file.type.startsWith("video/")) {
          finalUrl = await saveVideoToIdb(file);
        } else {
          finalUrl = await new Promise<string>((resolve) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ""));
            r.readAsDataURL(file);
          });
        }
      }
      await adminFetch("/media/admin/upload", {
        method: "POST",
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
          dataUrl: finalUrl,
          category: file.type.startsWith("video/") ? "video" : file.type === "application/pdf" ? "document" : "image",
        }),
      });
      setFeedback(`Uploaded "${file.name}" to Media Library.`);
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const filtered = media.filter((m) => {
    const matchType = filter === "ALL" || (m.category || "").toUpperCase() === filter;
    const matchQ = !search.trim() || (m.fileName || m.altText || "").toLowerCase().includes(search.toLowerCase());
    return matchType && matchQ;
  });

  return (
    <AdminShell title="Media Library" subtitle="Upload, preview, search, and reuse images, videos, and study documents across courses and the Visual Website Editor.">
      {() => (
        <div className="space-y-6">
          {feedback && (
            <div className="p-3 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
              {feedback}
            </div>
          )}

          <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-[240px]">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-[#718096] absolute left-3 top-2.5" />
                <input placeholder="Search assets..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-9 pr-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs" />
              </div>
              {["ALL", "IMAGE", "VIDEO", "DOCUMENT"].map((t) => (
                <button key={t} type="button" onClick={() => setFilter(t)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${filter === t ? "bg-[#17324D] text-white" : "bg-[#FAF9F6] text-[#526477]"}`}>
                  {t}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer">
              <Upload className="w-4 h-4 text-[#C49A59]" />
              <span>{uploading ? "Uploading..." : "Upload Media"}</span>
              <input type="file" accept="image/*,video/mp4,video/webm,application/pdf" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0] || null)} />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((m) => (
              <div key={m.id} className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-hidden flex flex-col justify-between">
                <div className="aspect-[16/10] bg-[#F1F6FB] overflow-hidden flex items-center justify-center">
                  {m.mimeType?.startsWith("video/") ? (
                    <SmartVideo src={m.publicUrl} className="w-full h-full object-cover" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.publicUrl} alt={m.altText || m.fileName} className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="p-4 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#10264A] truncate">{m.fileName || m.altText}</p>
                    <p className="text-[10px] text-[#526477] uppercase">{m.category || "image"}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(m.publicUrl);
                        setFeedback("Asset URL copied to clipboard.");
                      }}
                      className="p-1.5 rounded-lg border border-[#D8E2EE] text-[#2463A6] cursor-pointer"
                      title="Copy URL"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminFetch(`/admin/media/${m.id}`, { method: "DELETE" }).catch(() => {});
                        setMedia((prev) => prev.filter((x) => x.id !== m.id));
                      }}
                      className="p-1.5 rounded-lg border border-[#FECACA] text-[#B91C1C] cursor-pointer"
                      title="Delete Asset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
