"use client";

import React, { useState } from "react";
import Link from "@/components/SafeLink";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { applyCreator } from "@/lib/creator-auth";

export default function CreatorApplyPage() {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    designation: "",
    qualification: "",
    experienceYears: "",
    expertise: "",
    portfolioUrl: "",
    bio: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await applyCreator(form);
      setSubmitted(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit application");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      eyebrow="Creator Application"
      title="Apply to Teach at VLearnin"
      subtitle="Submit your academic and industry profile for administrator review and Creator Studio access."
      heroImage="/images/hero-3.jpg"
      heroHeading="Share Real-World Mastery With Ambitious Learners."
      heroDescription="Approved creators receive access to our Curriculum Studio, Video Lesson Manager, and Academic Review Board."
    >
      {submitted ? (
        <div className="space-y-4 text-center py-4">
          <CheckCircle2 className="w-10 h-10 text-[#15803D] mx-auto" />
          <h2 className="text-lg font-bold text-[#10264A]">Application Received</h2>
          <p className="text-xs text-[#526477]">{submitted}</p>
          <Link
            href="/creator/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2463A6] hover:underline"
          >
            Back to Creator Login â†’
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <div className="p-3 rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Full Name *"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
            />
            <input
              type="email"
              required
              placeholder="Email Address *"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
            />
            <input
              placeholder="Contact Number"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
            />
            <input
              required
              placeholder="Designation *"
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
            />
            <input
              placeholder="Qualification (e.g. MBA, CFA)"
              value={form.qualification}
              onChange={(e) => setForm({ ...form, qualification: e.target.value })}
              className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
            />
            <input
              placeholder="Teaching Experience (e.g. 5 Years)"
              value={form.experienceYears}
              onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
              className="px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
            />
          </div>
          <input
            required
            placeholder="Area of Expertise (e.g. Power BI, Financial Modelling) *"
            value={form.expertise}
            onChange={(e) => setForm({ ...form, expertise: e.target.value })}
            className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
          />
          <input
            placeholder="Portfolio / Sample Teaching URL"
            value={form.portfolioUrl}
            onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
            className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
          />
          <textarea
            rows={2}
            placeholder="Short Bio"
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Create Password (min 8 chars) *"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full px-3 py-2 rounded-[10px] border border-[#D8E2EE] text-xs"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-[12px] bg-[#17324D] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{loading ? "Submitting..." : "Submit Creator Application"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <p className="text-center text-xs text-[#526477]">
            Already approved?{" "}
            <Link href="/creator/login" className="text-[#2463A6] font-semibold hover:underline">
              Sign in â†’
            </Link>
          </p>
        </form>
      )}
    </AuthSplitLayout>
  );
}
