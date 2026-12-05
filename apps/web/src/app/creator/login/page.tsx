"use client";

import React, { useState } from "react";
import Link from "@/components/SafeLink";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail, Video } from "lucide-react";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { loginCreator } from "@/lib/creator-auth";

export default function CreatorLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await loginCreator(email, password);
      window.location.assign("/creator/dashboard/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid creator credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      eyebrow="VLearnin Creator Studio"
      title="Creator & Instructor Sign-In"
      subtitle="Build structured 30-hour curricula, upload lesson videos, and submit courses for academic approval."
      heroImage="/images/domain-analytics.jpg"
      heroHeading="Craft Industry-Ready Certification Courses."
      heroDescription="Design modular lessons, upload practical walkthroughs, manage assignments, and collaborate with the VLearnin Academic Board."
    >
      <div className="space-y-5">
        {error && (
          <div className="p-3.5 rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#10264A] mb-1.5">
              Creator Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#718096] absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="creator.demo@vlearnin.example"
                className="w-full pl-10 pr-4 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#10264A] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#718096] absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                className="w-full pl-10 pr-4 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-[12px] bg-[#17324D] hover:bg-[#10264A] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Video className="w-4 h-4 text-[#C49A59]" />
            <span>{loading ? "Signing in..." : "Enter Creator Studio"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-[#E1E6EC] space-y-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={async () => {
              setEmail("creator.demo@vlearnin.example");
              setPassword("VLearnin-Creator!2026");
              setLoading(true);
              setError("");
              try {
                await loginCreator("creator.demo@vlearnin.example", "VLearnin-Creator!2026");
                window.location.assign("/creator/dashboard/");
              } catch (err) {
                setError(err instanceof Error ? err.message : "Demo login failed");
              } finally {
                setLoading(false);
              }
            }}
            className="w-full text-left p-3 rounded-[10px] bg-[#FAF9F6] hover:bg-[#F1F6FB] border border-[#E1E6EC] hover:border-[#2463A6] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#10264A]">Demo Creator Account</span>
              <span className="text-[11px] font-semibold text-[#2463A6]">Sign in â†’</span>
            </div>
            <p className="text-[11px] font-mono text-[#526477] mt-0.5">
              ID: creator.demo@vlearnin.example Â· Pass: VLearnin-Creator!2026
            </p>
          </button>

          <div className="flex items-center justify-between text-xs text-[#526477]">
            <span>Want to teach with VLearnin?</span>
            <a href="/creator/apply/" className="font-semibold text-[#2463A6] hover:underline">
              Apply as Creator â†’
            </a>
          </div>
        </div>
      </div>
    </AuthSplitLayout>
  );
}
