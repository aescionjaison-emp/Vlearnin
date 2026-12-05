"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Eye,
  FileText,
  Plus,
  Send,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { CreatorShell, CreatorStatusBadge } from "@/components/creator/CreatorShell";
import { SmartVideo } from "@/components/SmartVideo";
import { creatorFetch } from "@/lib/creator-auth";
import { shouldUseDemoMode } from "@/lib/demo-store";
import { saveVideoToIdb } from "@/lib/media-idb";
import { COURSE_IMAGE_MAP } from "@/lib/api";

const STEPS = [
  "01 · Identity",
  "02 · Visuals",
  "03 · Curriculum",
  "04 · Lessons & Video",
  "05 · Preview",
  "06 · Submit",
];

function CreatorCoursesContent({
  data,
  reload,
}: {
  data: any;
  reload: () => Promise<void>;
}) {
  const courses: any[] = data.courses || [];
  const [selectedId, setSelectedId] = useState<string>(courses[0]?.id || "");
  const [step, setStep] = useState(0);
  const [categories, setCategories] = useState<any[]>([]);
  const [newCourseTitle, setNewCourseTitle] = useState("");
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [lessonForm, setLessonForm] = useState({
    moduleId: "",
    title: "",
    lessonType: "VIDEO",
    description: "",
    videoUrl: "",
    durationSeconds: 600,
  });
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editOverview, setEditOverview] = useState("");
  const [editIdealFor, setEditIdealFor] = useState("");
  const [editDurationHours, setEditDurationHours] = useState(30);

  useEffect(() => {
    creatorFetch<{ categories: any[] }>("/creator/categories")
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  const selected = courses.find((c) => c.id === selectedId) || courses[0] || null;

  useEffect(() => {
    if (selected) {
      setEditTitle(selected.title || "");
      setEditSummary(selected.summary || "");
      setEditOverview(selected.overview || "");
      setEditIdealFor(selected.idealFor || "");
      setEditDurationHours(Number(selected.durationHours || 30));
      setLessonForm((prev) => ({
        ...prev,
        moduleId: selected.modules?.[0]?.id || "",
      }));
    }
  }, [selected?.id, selected?.title, selected?.summary, selected?.overview]);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseTitle.trim()) return;
    const res = await creatorFetch<{ course: any }>("/creator/courses", {
      method: "POST",
      body: JSON.stringify({
        title: newCourseTitle,
        categoryId: categories[0]?.id,
        summary: "Practical 30-hour certification programme.",
      }),
    });
    setNewCourseTitle("");
    setSelectedId(res.course.id);
    setFeedback("New course draft created.");
    await reload();
  };

  const handleUpdateSelected = async (patch: any) => {
    if (!selected) return;
    await creatorFetch(`/creator/courses/${selected.id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    setFeedback("Course draft saved.");
    await reload();
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !newModuleTitle.trim()) return;
    await creatorFetch(`/creator/courses/${selected.id}/modules`, {
      method: "POST",
      body: JSON.stringify({ title: newModuleTitle, durationHours: 6 }),
    });
    setNewModuleTitle("");
    setFeedback("Module added.");
    await reload();
  };

  const handleFileUpload = async (
    file: File | null,
    target: "thumbnail" | "video",
  ) => {
    if (!file) return;
    setUploading(true);
    try {
      if (target === "video" && shouldUseDemoMode()) {
        const idbUrl = await saveVideoToIdb(file);
        const cleanTitle = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ").trim();
        setLessonForm((prev) => ({
          ...prev,
          lessonType: "VIDEO",
          title: prev.title.trim() ? prev.title : cleanTitle,
          videoUrl: idbUrl,
        }));
        setFeedback(`Video "${file.name}" attached. Click "Add Lesson" to save it to the module.`);
        return;
      }

      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let bin = "";
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      const base64 = btoa(bin);
      const dataUrl =
        file.size < 2.5 * 1024 * 1024
          ? `data:${file.type || (target === "video" ? "video/mp4" : "image/jpeg")};base64,${base64}`
          : undefined;
      const res = await creatorFetch<{ asset: { publicUrl: string } }>(
        "/media/creator/upload",
        {
          method: "POST",
          body: JSON.stringify({
            fileName: file.name,
            mimeType: file.type || (target === "video" ? "video/mp4" : "image/jpeg"),
            base64,
            dataUrl,
            category: target,
          }),
        },
      );
      if (target === "thumbnail") {
        await handleUpdateSelected({ imageUrl: res.asset.publicUrl });
      } else {
        const cleanTitle = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ").trim();
        setLessonForm((prev) => ({
          ...prev,
          lessonType: "VIDEO",
          title: prev.title.trim() ? prev.title : cleanTitle,
          videoUrl: res.asset.publicUrl,
        }));
        setFeedback(`Uploaded lesson video: ${file.name}. Click "Add Lesson" to save it to the module.`);
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    const modId = lessonForm.moduleId || selected?.modules?.[0]?.id;
    if (!modId || !lessonForm.title.trim()) return;
    await creatorFetch(`/creator/modules/${modId}/lessons`, {
      method: "POST",
      body: JSON.stringify(lessonForm),
    });
    setLessonForm({
      moduleId: modId,
      title: "",
      lessonType: "VIDEO",
      description: "",
      videoUrl: "",
      durationSeconds: 600,
    });
    setFeedback("Lesson added to curriculum.");
    await reload();
  };

  const handleDeleteLesson = async (lessonId: string) => {
    await creatorFetch(`/creator/lessons/${lessonId}`, { method: "DELETE" });
    setFeedback("Lesson removed.");
    await reload();
  };

  const handleSubmitForApproval = async () => {
    if (!selected) return;
    try {
      await creatorFetch(`/creator/courses/${selected.id}/submit`, { method: "POST" });
      setFeedback("Course submitted to the VLearnin Academic Board for review.");
      await reload();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Submission failed");
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="p-3.5 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D] flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback("")} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Top Selector & New Course */}
      <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={selected?.id || ""}
            onChange={(e) => setSelectedId(e.target.value)}
            className="px-3.5 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold bg-white"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.approvalStatus})
              </option>
            ))}
          </select>
          {selected && <CreatorStatusBadge status={selected.approvalStatus} />}
        </div>

        <form onSubmit={handleCreateCourse} className="flex items-center gap-2">
          <input
            placeholder="New Course Title..."
            value={newCourseTitle}
            onChange={(e) => setNewCourseTitle(e.target.value)}
            className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#C49A59]" />
            <span>Create Course</span>
          </button>
        </form>
      </div>

      {/* 6-Step Builder Stepper */}
      <div className="flex flex-wrap gap-2">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            className={`px-3.5 py-2 rounded-[10px] text-xs font-semibold border cursor-pointer ${
              step === idx
                ? "bg-[#17324D] text-white border-[#17324D]"
                : "bg-white text-[#526477] border-[#E1E6EC] hover:border-[#2463A6]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {selected && (
        <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-5">
          {step === 0 && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await handleUpdateSelected({
                  title: editTitle,
                  summary: editSummary,
                  overview: editOverview,
                  idealFor: editIdealFor,
                  durationHours: Number(editDurationHours),
                });
              }}
              className="space-y-4 max-w-2xl"
            >
              <h3 className="text-base font-bold text-[#10264A]">Course Identity</h3>
              <div>
                <label className="block text-xs font-semibold text-[#10264A] mb-1">Course Title</label>
                <input
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Course Title"
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#10264A] mb-1">Short Summary</label>
                <textarea
                  rows={2}
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  placeholder="Short Summary"
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#10264A] mb-1">Full Course Overview</label>
                <textarea
                  rows={3}
                  value={editOverview}
                  onChange={(e) => setEditOverview(e.target.value)}
                  placeholder="Full Course Overview"
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#10264A] mb-1">Target Audience</label>
                  <input
                    value={editIdealFor}
                    onChange={(e) => setEditIdealFor(e.target.value)}
                    placeholder="B.Com, BBA, BCA, MBA"
                    className="w-full px-3.5 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#10264A] mb-1">Duration (Hours)</label>
                  <input
                    type="number"
                    value={editDurationHours}
                    onChange={(e) => setEditDurationHours(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-[10px] border border-[#D8E2EE] text-sm"
                  />
                </div>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Course Changes
                </button>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold text-[#2463A6] cursor-pointer"
                >
                  Next: Visuals →
                </button>
              </div>
            </form>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div className="space-y-3">
                <h3 className="text-base font-bold text-[#10264A]">Course Thumbnail &amp; Artwork</h3>
                <p className="text-xs text-[#526477]">
                  Upload a course thumbnail (JPG/PNG/WebP) or paste an approved image path.
                </p>
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer">
                  <Upload className="w-4 h-4 text-[#C49A59]" />
                  <span>{uploading ? "Uploading..." : "Upload Thumbnail"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e.target.files?.[0] || null, "thumbnail")}
                  />
                </label>
              </div>
              <div className="relative aspect-[16/9] rounded-[14px] overflow-hidden border border-[#E1E6EC]">
                <Image
                  src={selected.imageUrl || COURSE_IMAGE_MAP[selected.slug] || "/images/course-ai-commerce.jpg"}
                  alt={selected.title}
                  fill
                  className="object-cover"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-[#10264A]">Curriculum Modules</h3>
              <form onSubmit={handleAddModule} className="flex gap-2">
                <input
                  required
                  placeholder="New Module Title..."
                  value={newModuleTitle}
                  onChange={(e) => setNewModuleTitle(e.target.value)}
                  className="flex-1 max-w-md px-3.5 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[10px] bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
                >
                  Add Module
                </button>
              </form>
              <div className="space-y-2">
                {(selected.modules || []).map((m: any) => (
                  <div key={m.id} className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-[#10264A]">
                        Module {m.moduleNumber}: {m.title}
                      </p>
                      <p className="text-xs text-[#526477]">{(m.lessons || []).length} lessons · {m.durationHours}h</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h3 className="text-base font-bold text-[#10264A]">Lesson Videos &amp; Materials</h3>
              <form onSubmit={handleAddLesson} className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={lessonForm.moduleId || selected.modules?.[0]?.id || ""}
                    onChange={(e) => setLessonForm({ ...lessonForm, moduleId: e.target.value })}
                    className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
                  >
                    {(selected.modules || []).map((m: any) => (
                      <option key={m.id} value={m.id}>
                        Module {m.moduleNumber}: {m.title}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Lesson Title *"
                    value={lessonForm.title}
                    onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                    className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
                  />
                  <select
                    value={lessonForm.lessonType}
                    onChange={(e) => setLessonForm({ ...lessonForm, lessonType: e.target.value })}
                    className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
                  >
                    <option value="VIDEO">Recorded Video</option>
                    <option value="TEXT">Text Lesson</option>
                    <option value="PDF">PDF Resource</option>
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8E2EE] bg-white text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#2463A6]" />
                    <span>{uploading ? "Uploading Video..." : "Upload Video (.mp4/.webm)"}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e.target.files?.[0] || null, "video")}
                    />
                  </label>
                  <input
                    placeholder="Or Video/Resource URL"
                    value={lessonForm.videoUrl}
                    onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
                  >
                    Add Lesson
                  </button>
                </div>
                {lessonForm.videoUrl && (
                  <div className="pt-2 space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#15803D]">
                      Video ready to attach — click &quot;Add Lesson&quot; to save it to the selected module:
                    </p>
                    <SmartVideo
                      src={lessonForm.videoUrl}
                      className="w-full max-w-md rounded-lg border border-[#E1E6EC] bg-black"
                    />
                  </div>
                )}
              </form>

              <div className="space-y-3">
                {(selected.modules || []).map((m: any) => (
                  <div key={m.id} className="border border-[#E1E6EC] rounded-[12px] overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#FAF9F6] border-b border-[#E1E6EC] text-xs font-bold text-[#10264A]">
                      Module {m.moduleNumber}: {m.title}
                    </div>
                    <div className="divide-y divide-[#E1E6EC]">
                      {(m.lessons || []).map((l: any) => (
                        <div key={l.id} className="px-4 py-3 space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              {l.lessonType === "VIDEO" ? (
                                <Video className="w-4 h-4 text-[#2463A6]" />
                              ) : (
                                <FileText className="w-4 h-4 text-[#C49A59]" />
                              )}
                              <div>
                                <p className="font-semibold text-[#10264A]">{l.title}</p>
                                <p className="text-[11px] text-[#526477]">{l.lessonType}</p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteLesson(l.id)}
                              className="p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {l.videoUrl && (
                            <SmartVideo
                              src={l.videoUrl}
                              className="w-full max-w-md rounded-lg border border-[#E1E6EC] bg-black"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-[#10264A] flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#2463A6]" />
                <span>Student-Facing Course Preview</span>
              </h3>
              <div className="p-6 rounded-[14px] bg-[#FAF9F6] border border-[#E1E6EC] grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-5 relative aspect-[16/10] rounded-[12px] overflow-hidden border border-[#E1E6EC]">
                  <Image
                    src={selected.imageUrl || COURSE_IMAGE_MAP[selected.slug] || "/images/course-ai-commerce.jpg"}
                    alt={selected.title}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="md:col-span-7 space-y-2">
                  <CreatorStatusBadge status={selected.approvalStatus} />
                  <h4 className="text-xl font-bold text-[#10264A]">{selected.title}</h4>
                  <p className="text-xs text-[#526477]">{selected.summary}</p>
                  <p className="text-xs font-semibold text-[#2463A6]">
                    {selected.modules?.length || 0} Modules · {selected.durationHours} Hours
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4 max-w-xl">
              <h3 className="text-base font-bold text-[#10264A]">Submit for Academic Board Approval</h3>
              <div className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] space-y-2 text-xs">
                <p className="flex items-center gap-2 text-[#15803D] font-semibold">
                  <CheckCircle2 className="w-4 h-4" /> Course Title: {selected.title}
                </p>
                <p className="flex items-center gap-2 text-[#15803D] font-semibold">
                  <CheckCircle2 className="w-4 h-4" /> Modules Ready: {selected.modules?.length || 0}
                </p>
              </div>
              <button
                type="button"
                onClick={handleSubmitForApproval}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] bg-[#17324D] hover:bg-[#10264A] text-white text-xs font-semibold cursor-pointer"
              >
                <Send className="w-4 h-4 text-[#C49A59]" />
                <span>Submit Course for Administrator Review</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function CreatorCoursesPage() {
  return (
    <CreatorShell
      title="Creator Course Builder"
      subtitle="Build modules, upload lesson videos, preview student experience, and submit for approval."
    >
      {({ data, reload }) => <CreatorCoursesContent data={data} reload={reload} />}
    </CreatorShell>
  );
}
