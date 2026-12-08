"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  Archive,
  CheckCircle2,
  Copy,
  Eye,
  FileText,
  GripVertical,
  Plus,
  Send,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { SmartVideo } from "@/components/SmartVideo";
import { adminFetch } from "@/lib/admin-auth";
import { COURSE_IMAGE_MAP } from "@/lib/api";
import { shouldUseDemoMode } from "@/lib/demo-store";
import { saveVideoToIdb } from "@/lib/media-idb";
import { uploadAssetToCloudStorage } from "@/lib/firebase-sync";

const STEPS = [
  "01 · Course Identity",
  "02 · Course Visuals",
  "03 · Curriculum Modules",
  "04 · Lessons & Videos",
  "05 · Course Preview",
  "06 · Publish Course",
];

const CATEGORIES = [
  { id: "ai-business-intelligence", name: "AI & Business Intelligence" },
  { id: "corporate-finance-capital-markets", name: "Corporate Finance & Capital Markets" },
  { id: "digital-marketing-creative-media", name: "Digital Marketing & Creative Media" },
];

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [step, setStep] = useState(0);
  const [newCourseTitle, setNewCourseTitle] = useState("");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: "",
    categoryId: CATEGORIES[0].id,
    feeAmount: 5000,
    durationHours: 30,
    level: "Beginner",
    summary: "Industry-aligned certification programme with hands-on projects.",
  });
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [dragModuleIdx, setDragModuleIdx] = useState<number | null>(null);

  const [identity, setIdentity] = useState({
    title: "",
    categoryId: CATEGORIES[0].id,
    summary: "",
    overview: "",
    durationHours: 30,
    feeAmount: 5000,
    idealFor: "",
    eligibility: "",
    level: "Beginner",
    outcomesText: "",
  });

  const [lessonForm, setLessonForm] = useState({
    moduleId: "",
    title: "",
    lessonType: "VIDEO",
    description: "",
    videoUrl: "",
    resourceUrl: "",
    durationSeconds: 600,
  });

  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [assessmentTitle, setAssessmentTitle] = useState("Final Course Assessment");
  const [passingScore, setPassingScore] = useState(70);
  const [assessmentPdfUrl, setAssessmentPdfUrl] = useState("");
  const [assessmentQuestions, setAssessmentQuestions] = useState<
    Array<{ id: string; prompt: string; options: string[]; correctIndex: number }>
  >([]);
  const [newQuestion, setNewQuestion] = useState({
    prompt: "",
    optionA: "",
    optionB: "",
    optionC: "",
    optionD: "",
    correctIndex: 0,
  });

  const loadCourses = async () => {
    try {
      const res = await adminFetch<{ courses: any[] }>("/admin/courses");
      const list = res.courses || [];
      setCourses(list);
      if (list.length > 0 && (!selectedId || !list.some((c) => c.id === selectedId))) {
        setSelectedId(list[0].id);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadCourses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = courses.find((c) => c.id === selectedId) || courses[0] || null;

  useEffect(() => {
    if (selected) {
      setIdentity({
        title: selected.title || "",
        categoryId: selected.categoryId || CATEGORIES[0].id,
        summary: selected.summary || "",
        overview: selected.overview || "",
        durationHours: Number(selected.durationHours || 30),
        feeAmount: Number(selected.feeAmount ?? 5000),
        idealFor: selected.idealFor || "",
        eligibility: selected.eligibility || "",
        level: selected.level || "Beginner",
        outcomesText: Array.isArray(selected.outcomes)
          ? selected.outcomes.map((o: any) => o.description || o).join("\n")
          : "",
      });
      setLessonForm((prev) => ({
        ...prev,
        moduleId: selected.modules?.[0]?.id || "",
      }));
      const asmt = (selected as any).assessment;
      setAssessmentTitle(asmt?.title || `${selected.title} — Final Assessment`);
      setPassingScore(Number(asmt?.passingScore ?? 70));
      setAssessmentPdfUrl(asmt?.pdfUrl || "");
      setAssessmentQuestions(Array.isArray(asmt?.questions) ? asmt.questions : []);
    }
  }, [selected?.id]);

  const createCourseRecord = async (payload: {
    title: string;
    categoryId: string;
    feeAmount: number;
    durationHours: number;
    level: string;
    summary: string;
  }) => {
    try {
      const res = await adminFetch<{ course: any }>("/admin/courses", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setNewCourseTitle("");
      setCreateModalOpen(false);
      if (res.course?.id) setSelectedId(res.course.id);
      setStep(0);
      setFeedback(`New course "${payload.title}" draft created.`);
      await loadCourses();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not create course.");
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseTitle.trim()) {
      setCreateModalOpen(true);
      return;
    }
    await createCourseRecord({
      title: newCourseTitle.trim(),
      categoryId: CATEGORIES[0].id,
      summary: "Industry-aligned certification programme with hands-on projects.",
      feeAmount: 5000,
      durationHours: 30,
      level: "Beginner",
    });
  };

  const handleUpdateCourse = async (patch: any, msg = "Course updated.") => {
    if (!selected) return;
    await adminFetch(`/admin/courses/${selected.id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    setFeedback(msg);
    await loadCourses();
  };

  const handleAssetUpload = async (
    file: File | null,
    target: "thumbnail" | "banner" | "promoVideo" | "lessonVideo" | "lessonPdf",
  ) => {
    if (!file || !selected) return;
    setUploading(true);
    try {
      // Attempt Firebase Cloud Storage first for cross-device persistence
      const cloudUrl = await uploadAssetToCloudStorage(
        file,
        target === "lessonVideo" || target === "promoVideo" ? "videos" : "images",
      );

      let finalUrl = cloudUrl || "";
      if (!finalUrl && shouldUseDemoMode()) {
        if (target === "lessonVideo" || target === "promoVideo") {
          finalUrl = await saveVideoToIdb(file);
        } else {
          finalUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ""));
            reader.readAsDataURL(file);
          });
        }
      } else if (!finalUrl) {
        const buf = await file.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let bin = "";
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        const res = await adminFetch<{ asset: { publicUrl: string } }>("/media/admin/upload", {
          method: "POST",
          body: JSON.stringify({
            fileName: file.name,
            mimeType: file.type || "application/octet-stream",
            base64: btoa(bin),
            category: target,
          }),
        });
        finalUrl = res.asset.publicUrl;
      }

      if (target === "thumbnail") {
        await handleUpdateCourse({ imageUrl: finalUrl }, "Course thumbnail updated.");
      } else if (target === "banner") {
        await handleUpdateCourse({ bannerImageUrl: finalUrl }, "Course banner updated.");
      } else if (target === "promoVideo") {
        await handleUpdateCourse({ promoVideoUrl: finalUrl }, "Promotional video updated.");
      } else if (target === "lessonVideo") {
        const cleanTitle = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ").trim();
        setLessonForm((prev) => ({
          ...prev,
          lessonType: "VIDEO",
          title: prev.title.trim() ? prev.title : cleanTitle,
          videoUrl: finalUrl,
        }));
        setFeedback(`Video "${file.name}" ready. Click "Add Lesson" to save it.`);
      } else {
        setLessonForm((prev) => ({
          ...prev,
          lessonType: "PDF",
          resourceUrl: finalUrl,
        }));
        setFeedback(`Study material "${file.name}" attached.`);
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleAssessmentFileUpload = async (file: File | null) => {
    if (!file || !selected) return;
    setUploading(true);
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith(".pdf")) {
        const cloudUrl = await uploadAssetToCloudStorage(file, "images");
        const finalUrl =
          cloudUrl ||
          (await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ""));
            reader.readAsDataURL(file);
          }));
        setAssessmentPdfUrl(finalUrl);
        await handleUpdateCourse(
          {
            assessment: {
              title: assessmentTitle,
              passingScore,
              pdfUrl: finalUrl,
              questions: assessmentQuestions,
            },
          },
          `Assessment PDF "${file.name}" uploaded and saved.`,
        );
        return;
      }

      const text = await file.text();
      let parsed: Array<{ id: string; prompt: string; options: string[]; correctIndex: number }> = [];
      if (lower.endsWith(".json")) {
        const raw = JSON.parse(text);
        const arr = Array.isArray(raw) ? raw : raw.questions || [];
        parsed = arr
          .filter((q: any) => q?.prompt && Array.isArray(q?.options) && q.options.length >= 2)
          .map((q: any, idx: number) => ({
            id: q.id || `q-${Date.now()}-${idx}`,
            prompt: String(q.prompt),
            options: q.options.slice(0, 4).map(String),
            correctIndex: Number(q.correctIndex ?? 0),
          }));
      } else {
        // CSV: prompt,optionA,optionB,optionC,optionD,correctIndex(1-4 or 0-3)
        const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        lines.forEach((line, idx) => {
          if (idx === 0 && line.toLowerCase().startsWith("question")) return;
          const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
          if (cols.length >= 4) {
            const opts = cols.slice(1, 5).filter(Boolean);
            const rawCorrect = Number(cols[5] ?? 1);
            const correctIndex = rawCorrect >= 1 && rawCorrect <= opts.length ? rawCorrect - 1 : Math.max(0, Math.min(opts.length - 1, rawCorrect));
            parsed.push({
              id: `q-${Date.now()}-${idx}`,
              prompt: cols[0],
              options: opts,
              correctIndex,
            });
          }
        });
      }

      if (parsed.length === 0) {
        setFeedback("No valid questions found in file. Use JSON or CSV (Question,OptionA,OptionB,OptionC,OptionD,CorrectNumber).");
        return;
      }

      const merged = [...assessmentQuestions, ...parsed];
      setAssessmentQuestions(merged);
      await handleUpdateCourse(
        {
          assessment: {
            title: assessmentTitle,
            passingScore,
            pdfUrl: assessmentPdfUrl,
            questions: merged,
          },
        },
        `Uploaded ${parsed.length} assessment question(s) from "${file.name}".`,
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Assessment upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveAssessment = async () => {
    if (!selected) return;
    await handleUpdateCourse(
      {
        assessment: {
          title: assessmentTitle.trim() || `${selected.title} — Final Assessment`,
          passingScore: Number(passingScore || 70),
          pdfUrl: assessmentPdfUrl,
          questions: assessmentQuestions,
        },
      },
      `Assessment saved (${assessmentQuestions.length} question${assessmentQuestions.length === 1 ? "" : "s"}).`,
    );
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !newModuleTitle.trim()) return;
    await adminFetch(`/admin/v3/courses/${selected.id}/modules`, {
      method: "POST",
      body: JSON.stringify({ title: newModuleTitle.trim(), durationHours: 6 }),
    });
    setNewModuleTitle("");
    setFeedback("Module added.");
    await loadCourses();
  };

  const handleDuplicateModule = async (m: any) => {
    if (!selected) return;
    await adminFetch(`/admin/v3/courses/${selected.id}/modules`, {
      method: "POST",
      body: JSON.stringify({
        title: `${m.title} (Copy)`,
        durationHours: m.durationHours || 6,
        summary: m.summary || "",
        lessons: (m.lessons || []).map((l: any) => ({ ...l, id: `les-${Date.now()}-${Math.random()}` })),
      }),
    });
    setFeedback(`Duplicated "${m.title}".`);
    await loadCourses();
  };

  const handleDeleteModule = async (moduleId: string) => {
    await adminFetch(`/admin/v3/modules/${moduleId}`, { method: "DELETE" });
    setFeedback("Module removed.");
    await loadCourses();
  };

  const handleDropModule = async (targetIdx: number) => {
    if (dragModuleIdx === null || dragModuleIdx === targetIdx || !selected) return;
    const mods = [...(selected.modules || [])];
    const [moved] = mods.splice(dragModuleIdx, 1);
    mods.splice(targetIdx, 0, moved);
    setDragModuleIdx(null);
    await adminFetch(`/admin/v3/courses/${selected.id}/modules/reorder`, {
      method: "POST",
      body: JSON.stringify({ moduleIds: mods.map((m) => m.id) }),
    });
    setFeedback("Module order saved.");
    await loadCourses();
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    const modId = lessonForm.moduleId || selected?.modules?.[0]?.id;
    if (!modId || !lessonForm.title.trim()) return;
    await adminFetch(`/admin/v3/modules/${modId}/lessons`, {
      method: "POST",
      body: JSON.stringify(lessonForm),
    });
    setLessonForm({
      moduleId: modId,
      title: "",
      lessonType: "VIDEO",
      description: "",
      videoUrl: "",
      resourceUrl: "",
      durationSeconds: 600,
    });
    setFeedback("Lesson added to curriculum.");
    await loadCourses();
  };

  const handleDeleteLesson = async (lessonId: string) => {
    await adminFetch(`/admin/v3/lessons/${lessonId}`, { method: "DELETE" });
    setFeedback("Lesson removed.");
    await loadCourses();
  };

  const handleSetStatus = async (status: "DRAFT" | "PUBLISHED" | "ARCHIVED") => {
    if (!selected) return;
    await adminFetch(`/admin/v3/courses/${selected.id}/status`, {
      method: "POST",
      body: JSON.stringify({ status }),
    });
    setFeedback(
      status === "PUBLISHED"
        ? `"${selected.title}" is now LIVE on the public website and open for student enrollment!`
        : `Course status updated to ${status}.`,
    );
    await loadCourses();
  };

  return (
    <AdminShell
      title="Course Management & 6-Step Builder"
      subtitle="Create, configure, upload videos, preview, and publish courses directly to the public website."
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

          {/* Top Course Selector & Create */}
          <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <select
                value={selected?.id || ""}
                onChange={(e) => setSelectedId(e.target.value)}
                className="px-3.5 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold bg-white max-w-md"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.status})
                  </option>
                ))}
              </select>
              {selected && <AdminStatusBadge status={selected.status} />}
            </div>

            <form onSubmit={handleCreateCourse} className="flex items-center gap-2">
              <input
                placeholder="New Course Title..."
                value={newCourseTitle}
                onChange={(e) => setNewCourseTitle(e.target.value)}
                className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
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

          {/* 6-Step Navigation */}
          <div className="flex flex-wrap gap-2">
            {STEPS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => setStep(idx)}
                className={`px-4 py-2 rounded-[10px] text-xs font-semibold cursor-pointer transition-colors ${
                  step === idx
                    ? "bg-[#17324D] text-white"
                    : "bg-white border border-[#E1E6EC] text-[#526477] hover:bg-[#FAF9F6]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {selected && (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6">
              {/* STEP 1: COURSE IDENTITY */}
              {step === 0 && (
                <div className="space-y-4 max-w-2xl">
                  <h3 className="text-base font-bold text-[#10264A]">Step 1 · Course Identity</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#10264A] mb-1">Course Name</label>
                      <input
                        value={identity.title}
                        onChange={(e) => setIdentity({ ...identity, title: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#10264A] mb-1">Category</label>
                      <select
                        value={identity.categoryId}
                        onChange={(e) => setIdentity({ ...identity, categoryId: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm bg-white"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#10264A] mb-1">Course Fee (₹)</label>
                      <input
                        type="number"
                        value={identity.feeAmount}
                        onChange={(e) => setIdentity({ ...identity, feeAmount: Number(e.target.value) })}
                        className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#10264A] mb-1">Duration (Hours)</label>
                      <input
                        type="number"
                        value={identity.durationHours}
                        onChange={(e) => setIdentity({ ...identity, durationHours: Number(e.target.value) })}
                        className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#10264A] mb-1">Course Level</label>
                      <select
                        value={identity.level}
                        onChange={(e) => setIdentity({ ...identity, level: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm bg-white"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#10264A] mb-1">Eligibility / Ideal For</label>
                      <input
                        value={identity.idealFor}
                        onChange={(e) => setIdentity({ ...identity, idealFor: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#10264A] mb-1">Short Description</label>
                    <textarea
                      rows={2}
                      value={identity.summary}
                      onChange={(e) => setIdentity({ ...identity, summary: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#10264A] mb-1">Detailed Overview</label>
                    <textarea
                      rows={3}
                      value={identity.overview}
                      onChange={(e) => setIdentity({ ...identity, overview: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateCourse({
                        title: identity.title,
                        categoryId: identity.categoryId,
                        summary: identity.summary,
                        overview: identity.overview,
                        durationHours: identity.durationHours,
                        durationLabel: `${identity.durationHours} Hours`,
                        feeAmount: identity.feeAmount,
                        idealFor: identity.idealFor,
                        eligibility: identity.eligibility,
                        level: identity.level,
                      })
                    }
                    className="px-5 py-2.5 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Course Identity
                  </button>
                </div>
              )}

              {/* STEP 2: COURSE VISUALS */}
              {step === 1 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  <div className="space-y-4">
                    <h3 className="text-base font-bold text-[#10264A]">Step 2 · Course Visuals &amp; Promo Media</h3>
                    <div className="flex flex-wrap gap-3">
                      <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer">
                        <Upload className="w-4 h-4 text-[#C49A59]" />
                        <span>{uploading ? "Uploading..." : "Upload Thumbnail"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleAssetUpload(e.target.files?.[0] || null, "thumbnail")}
                        />
                      </label>
                      <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] border border-[#D8E2EE] text-[#10264A] text-xs font-semibold cursor-pointer">
                        <Upload className="w-4 h-4 text-[#2463A6]" />
                        <span>Upload Banner Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleAssetUpload(e.target.files?.[0] || null, "banner")}
                        />
                      </label>
                      <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] border border-[#D8E2EE] text-[#10264A] text-xs font-semibold cursor-pointer">
                        <Video className="w-4 h-4 text-[#C49A59]" />
                        <span>Upload Promo Video</span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          className="hidden"
                          onChange={(e) => handleAssetUpload(e.target.files?.[0] || null, "promoVideo")}
                        />
                      </label>
                    </div>
                    {selected.promoVideoUrl && (
                      <SmartVideo
                        src={selected.promoVideoUrl}
                        className="w-full rounded-[12px] border border-[#E1E6EC] bg-black"
                      />
                    )}
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#526477]">Course Card Preview</p>
                    <div className="relative aspect-[16/9] rounded-[14px] overflow-hidden border border-[#E1E6EC]">
                      <Image
                        src={selected.imageUrl || COURSE_IMAGE_MAP[selected.slug] || "/images/course-ai-commerce.jpg"}
                        alt={selected.title}
                        fill
                        className="object-cover"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: CURRICULUM MODULES (WITH DRAG & DROP REORDER + DUPLICATE) */}
              {step === 2 && (
                <div className="space-y-4">
                  <h3 className="text-base font-bold text-[#10264A]">
                    Step 3 · Curriculum Modules (Drag &amp; Drop to Reorder)
                  </h3>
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
                    {(selected.modules || []).map((m: any, idx: number) => (
                      <div
                        key={m.id}
                        draggable
                        onDragStart={() => setDragModuleIdx(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropModule(idx)}
                        className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] flex items-center justify-between gap-3 cursor-move"
                      >
                        <div className="flex items-center gap-3">
                          <GripVertical className="w-4 h-4 text-[#718096]" />
                          <div>
                            <p className="text-sm font-bold text-[#10264A]">
                              Module {m.moduleNumber || idx + 1}: {m.title}
                            </p>
                            <p className="text-xs text-[#526477]">
                              {(m.lessons || []).length} lessons · {m.durationHours || 6}h
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDuplicateModule(m)}
                            className="p-1.5 rounded-lg border border-[#D8E2EE] bg-white text-[#2463A6] cursor-pointer"
                            title="Duplicate Module"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteModule(m.id)}
                            className="p-1.5 rounded-lg border border-[#FECACA] bg-white text-[#B91C1C] cursor-pointer"
                            title="Delete Module"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* ASSESSMENT & QUIZ UPLOAD */}
                  <div className="p-5 rounded-[14px] bg-[#FAF9F6] border border-[#E1E6EC] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-bold text-[#10264A]">
                          Course Assessment &amp; Quiz Upload
                        </h4>
                        <p className="text-xs text-[#526477]">
                          Upload a CSV/JSON question bank, attach an Assessment PDF, or add quiz questions for student certification.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8E2EE] bg-white text-xs font-semibold cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-[#2463A6]" />
                          <span>{uploading ? "Uploading..." : "Upload CSV / JSON"}</span>
                          <input
                            type="file"
                            accept=".csv,.json,application/json,text/csv"
                            className="hidden"
                            onChange={(e) => handleAssessmentFileUpload(e.target.files?.[0] || null)}
                          />
                        </label>
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8E2EE] bg-white text-xs font-semibold cursor-pointer">
                          <FileText className="w-3.5 h-3.5 text-[#C49A59]" />
                          <span>Upload Assessment PDF</span>
                          <input
                            type="file"
                            accept="application/pdf"
                            className="hidden"
                            onChange={(e) => handleAssessmentFileUpload(e.target.files?.[0] || null)}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#526477] mb-1">Assessment Title</label>
                        <input
                          value={assessmentTitle}
                          onChange={(e) => setAssessmentTitle(e.target.value)}
                          placeholder="Final Course Assessment"
                          className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#526477] mb-1">Passing Score (%)</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={passingScore}
                          onChange={(e) => setPassingScore(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
                        />
                      </div>
                    </div>

                    {assessmentPdfUrl && (
                      <p className="text-xs text-[#15803D] font-semibold">
                        ✓ Assessment PDF attached ({assessmentPdfUrl.slice(0, 60)}...)
                      </p>
                    )}

                    <div className="p-3.5 rounded-[12px] bg-white border border-[#E1E6EC] space-y-2.5">
                      <p className="text-xs font-bold text-[#10264A]">Add Question Manually</p>
                      <input
                        placeholder="Question prompt *"
                        value={newQuestion.prompt}
                        onChange={(e) => setNewQuestion({ ...newQuestion, prompt: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          placeholder="Option A *"
                          value={newQuestion.optionA}
                          onChange={(e) => setNewQuestion({ ...newQuestion, optionA: e.target.value })}
                          className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs"
                        />
                        <input
                          placeholder="Option B *"
                          value={newQuestion.optionB}
                          onChange={(e) => setNewQuestion({ ...newQuestion, optionB: e.target.value })}
                          className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs"
                        />
                        <input
                          placeholder="Option C"
                          value={newQuestion.optionC}
                          onChange={(e) => setNewQuestion({ ...newQuestion, optionC: e.target.value })}
                          className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs"
                        />
                        <input
                          placeholder="Option D"
                          value={newQuestion.optionD}
                          onChange={(e) => setNewQuestion({ ...newQuestion, optionD: e.target.value })}
                          className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <select
                          value={newQuestion.correctIndex}
                          onChange={(e) => setNewQuestion({ ...newQuestion, correctIndex: Number(e.target.value) })}
                          className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white"
                        >
                          <option value={0}>Correct Answer: Option A</option>
                          <option value={1}>Correct Answer: Option B</option>
                          <option value={2}>Correct Answer: Option C</option>
                          <option value={3}>Correct Answer: Option D</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            const opts = [newQuestion.optionA, newQuestion.optionB, newQuestion.optionC, newQuestion.optionD]
                              .map((s) => s.trim())
                              .filter(Boolean);
                            if (!newQuestion.prompt.trim() || opts.length < 2) {
                              setFeedback("Enter a question prompt and at least 2 options.");
                              return;
                            }
                            const nextQ = {
                              id: `q-${Date.now()}`,
                              prompt: newQuestion.prompt.trim(),
                              options: opts,
                              correctIndex: Math.min(newQuestion.correctIndex, opts.length - 1),
                            };
                            setAssessmentQuestions((prev) => [...prev, nextQ]);
                            setNewQuestion({ prompt: "", optionA: "", optionB: "", optionC: "", optionD: "", correctIndex: 0 });
                          }}
                          className="px-3.5 py-2 rounded-lg bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
                        >
                          + Add Question
                        </button>
                      </div>
                    </div>

                    {assessmentQuestions.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-[#10264A]">
                          Uploaded Questions ({assessmentQuestions.length})
                        </p>
                        {assessmentQuestions.map((q, idx) => (
                          <div
                            key={q.id || idx}
                            className="p-3 rounded-lg bg-white border border-[#E1E6EC] flex items-start justify-between gap-3 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-[#10264A]">
                                Q{idx + 1}. {q.prompt}
                              </p>
                              <p className="text-[#526477] mt-1">
                                Answer: <strong className="text-[#15803D]">{q.options[q.correctIndex] || q.options[0]}</strong> ({q.options.length} options)
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setAssessmentQuestions((prev) => prev.filter((_, i) => i !== idx))}
                              className="p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleSaveAssessment}
                        className="px-4 py-2.5 rounded-[10px] bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold cursor-pointer"
                      >
                        Save Course Assessment
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: LESSONS, VIDEOS & ASSESSMENTS */}
              {step === 3 && (
                <div className="space-y-5">
                  <h3 className="text-base font-bold text-[#10264A]">Step 4 · Lesson Videos, Materials &amp; Assessments</h3>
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
                        <span>{uploading ? "Uploading..." : "Upload Video (.mp4/.webm)"}</span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          className="hidden"
                          onChange={(e) => handleAssetUpload(e.target.files?.[0] || null, "lessonVideo")}
                        />
                      </label>
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8E2EE] bg-white text-xs font-semibold cursor-pointer">
                        <FileText className="w-3.5 h-3.5 text-[#C49A59]" />
                        <span>Upload PDF</span>
                        <input
                          type="file"
                          accept="application/pdf"
                          className="hidden"
                          onChange={(e) => handleAssetUpload(e.target.files?.[0] || null, "lessonPdf")}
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
                      <SmartVideo
                        src={lessonForm.videoUrl}
                        className="w-full max-w-md rounded-lg border border-[#E1E6EC] bg-black"
                      />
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

                  {/* ASSESSMENT & QUIZ UPLOAD */}
                  <div className="p-5 rounded-[14px] bg-[#FAF9F6] border border-[#E1E6EC] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-bold text-[#10264A]">
                          Course Assessment &amp; Quiz Upload
                        </h4>
                        <p className="text-xs text-[#526477]">
                          Upload a CSV/JSON question bank, attach an Assessment PDF, or add quiz questions for student certification.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8E2EE] bg-white text-xs font-semibold cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-[#2463A6]" />
                          <span>{uploading ? "Uploading..." : "Upload CSV / JSON"}</span>
                          <input
                            type="file"
                            accept=".csv,.json,application/json,text/csv"
                            className="hidden"
                            onChange={(e) => handleAssessmentFileUpload(e.target.files?.[0] || null)}
                          />
                        </label>
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8E2EE] bg-white text-xs font-semibold cursor-pointer">
                          <FileText className="w-3.5 h-3.5 text-[#C49A59]" />
                          <span>Upload Assessment PDF</span>
                          <input
                            type="file"
                            accept="application/pdf"
                            className="hidden"
                            onChange={(e) => handleAssessmentFileUpload(e.target.files?.[0] || null)}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#526477] mb-1">Assessment Title</label>
                        <input
                          value={assessmentTitle}
                          onChange={(e) => setAssessmentTitle(e.target.value)}
                          placeholder="Final Course Assessment"
                          className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#526477] mb-1">Passing Score (%)</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={passingScore}
                          onChange={(e) => setPassingScore(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
                        />
                      </div>
                    </div>

                    {assessmentPdfUrl && (
                      <p className="text-xs text-[#15803D] font-semibold">
                        ✓ Assessment PDF attached ({assessmentPdfUrl.slice(0, 60)}...)
                      </p>
                    )}

                    <div className="p-3.5 rounded-[12px] bg-white border border-[#E1E6EC] space-y-2.5">
                      <p className="text-xs font-bold text-[#10264A]">Add Question Manually</p>
                      <input
                        placeholder="Question prompt *"
                        value={newQuestion.prompt}
                        onChange={(e) => setNewQuestion({ ...newQuestion, prompt: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          placeholder="Option A *"
                          value={newQuestion.optionA}
                          onChange={(e) => setNewQuestion({ ...newQuestion, optionA: e.target.value })}
                          className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs"
                        />
                        <input
                          placeholder="Option B *"
                          value={newQuestion.optionB}
                          onChange={(e) => setNewQuestion({ ...newQuestion, optionB: e.target.value })}
                          className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs"
                        />
                        <input
                          placeholder="Option C"
                          value={newQuestion.optionC}
                          onChange={(e) => setNewQuestion({ ...newQuestion, optionC: e.target.value })}
                          className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs"
                        />
                        <input
                          placeholder="Option D"
                          value={newQuestion.optionD}
                          onChange={(e) => setNewQuestion({ ...newQuestion, optionD: e.target.value })}
                          className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <select
                          value={newQuestion.correctIndex}
                          onChange={(e) => setNewQuestion({ ...newQuestion, correctIndex: Number(e.target.value) })}
                          className="px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs bg-white"
                        >
                          <option value={0}>Correct Answer: Option A</option>
                          <option value={1}>Correct Answer: Option B</option>
                          <option value={2}>Correct Answer: Option C</option>
                          <option value={3}>Correct Answer: Option D</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            const opts = [newQuestion.optionA, newQuestion.optionB, newQuestion.optionC, newQuestion.optionD]
                              .map((s) => s.trim())
                              .filter(Boolean);
                            if (!newQuestion.prompt.trim() || opts.length < 2) {
                              setFeedback("Enter a question prompt and at least 2 options.");
                              return;
                            }
                            const nextQ = {
                              id: `q-${Date.now()}`,
                              prompt: newQuestion.prompt.trim(),
                              options: opts,
                              correctIndex: Math.min(newQuestion.correctIndex, opts.length - 1),
                            };
                            setAssessmentQuestions((prev) => [...prev, nextQ]);
                            setNewQuestion({ prompt: "", optionA: "", optionB: "", optionC: "", optionD: "", correctIndex: 0 });
                          }}
                          className="px-3.5 py-2 rounded-lg bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
                        >
                          + Add Question
                        </button>
                      </div>
                    </div>

                    {assessmentQuestions.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-[#10264A]">
                          Uploaded Questions ({assessmentQuestions.length})
                        </p>
                        {assessmentQuestions.map((q, idx) => (
                          <div
                            key={q.id || idx}
                            className="p-3 rounded-lg bg-white border border-[#E1E6EC] flex items-start justify-between gap-3 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-[#10264A]">
                                Q{idx + 1}. {q.prompt}
                              </p>
                              <p className="text-[#526477] mt-1">
                                Answer: <strong className="text-[#15803D]">{q.options[q.correctIndex] || q.options[0]}</strong> ({q.options.length} options)
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setAssessmentQuestions((prev) => prev.filter((_, i) => i !== idx))}
                              className="p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleSaveAssessment}
                        className="px-4 py-2.5 rounded-[10px] bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold cursor-pointer"
                      >
                        Save Course Assessment
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 5: COURSE PREVIEW */}
              {step === 4 && (
                <div className="space-y-4">
                  <h3 className="text-base font-bold text-[#10264A] flex items-center gap-2">
                    <Eye className="w-4 h-4 text-[#2463A6]" />
                    <span>Step 5 · Student-Facing Course Preview</span>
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
                      <AdminStatusBadge status={selected.status} />
                      <h4 className="text-xl font-bold text-[#10264A]">{selected.title}</h4>
                      <p className="text-xs text-[#526477]">{selected.summary}</p>
                      <p className="text-xs font-semibold text-[#2463A6]">
                        {selected.modules?.length || 0} Modules · {selected.durationHours} Hours · ₹{Number(selected.feeAmount ?? 5000).toLocaleString("en-IN")} · {selected.level || "Beginner"}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 6: PUBLISH COURSE */}
              {step === 5 && (
                <div className="space-y-5 max-w-xl">
                  <h3 className="text-base font-bold text-[#10264A]">Step 6 · Publish Course</h3>
                  <div className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] space-y-2 text-xs">
                    <p className="flex items-center gap-2 text-[#15803D] font-semibold">
                      <CheckCircle2 className="w-4 h-4" /> Course: {selected.title}
                    </p>
                    <p className="flex items-center gap-2 text-[#15803D] font-semibold">
                      <CheckCircle2 className="w-4 h-4" /> Modules Ready: {selected.modules?.length || 0}
                    </p>
                    <p className="flex items-center gap-2 text-[#10264A] font-semibold">
                      Fee: ₹{Number(selected.feeAmount ?? 5000).toLocaleString("en-IN")} · Current Status: {selected.status}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => handleSetStatus("PUBLISHED")}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>Publish Now</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetStatus("DRAFT")}
                      className="inline-flex items-center gap-2 px-4 py-3 rounded-[12px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
                    >
                      <span>Save Draft / Unpublish</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="inline-flex items-center gap-2 px-4 py-3 rounded-[12px] border border-[#D8E2EE] text-[#10264A] text-xs font-semibold cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetStatus("ARCHIVED")}
                      className="inline-flex items-center gap-2 px-4 py-3 rounded-[12px] border border-[#FECACA] text-[#B91C1C] text-xs font-semibold cursor-pointer"
                    >
                      <Archive className="w-4 h-4" />
                      <span>Archive</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
          {createModalOpen && (
            <div className="fixed inset-0 z-50 bg-[#10264A]/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white border border-[#E1E6EC] rounded-[18px] max-w-lg w-full p-6 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#E1E6EC] pb-3">
                  <div>
                    <h3 className="text-base font-bold text-[#10264A]">Create New Course</h3>
                    <p className="text-xs text-[#526477]">Add a new certification programme to the 6-step builder.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="text-xs text-[#526477] underline cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!createForm.title.trim()) return;
                    await createCourseRecord({
                      ...createForm,
                      title: createForm.title.trim(),
                    });
                    setCreateForm({
                      title: "",
                      categoryId: CATEGORIES[0].id,
                      feeAmount: 5000,
                      durationHours: 30,
                      level: "Beginner",
                      summary: "Industry-aligned certification programme with hands-on projects.",
                    });
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label className="block text-xs font-semibold text-[#10264A] mb-1">Course Name *</label>
                    <input
                      required
                      autoFocus
                      placeholder="e.g. Certified Python & AI Automation"
                      value={createForm.title}
                      onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#10264A] mb-1">Category</label>
                      <select
                        value={createForm.categoryId}
                        onChange={(e) => setCreateForm({ ...createForm, categoryId: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#10264A] mb-1">Course Level</label>
                      <select
                        value={createForm.level}
                        onChange={(e) => setCreateForm({ ...createForm, level: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-xs bg-white"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#10264A] mb-1">Course Fee (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={createForm.feeAmount}
                        onChange={(e) => setCreateForm({ ...createForm, feeAmount: Number(e.target.value) })}
                        className="w-full px-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#10264A] mb-1">Duration (Hours)</label>
                      <input
                        type="number"
                        min={1}
                        value={createForm.durationHours}
                        onChange={(e) => setCreateForm({ ...createForm, durationHours: Number(e.target.value) })}
                        className="w-full px-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#10264A] mb-1">Short Description</label>
                    <textarea
                      rows={2}
                      value={createForm.summary}
                      onChange={(e) => setCreateForm({ ...createForm, summary: e.target.value })}
                      className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setCreateModalOpen(false)}
                      className="px-4 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold text-[#526477] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-[10px] bg-[#17324D] hover:bg-[#10264A] text-white text-xs font-semibold cursor-pointer"
                    >
                      Create Course Draft
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
