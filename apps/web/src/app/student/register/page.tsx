"use client";

import React, { Suspense, useState } from "react";
import Link from "@/components/SafeLink";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, GraduationCap, Lock, Mail, Phone, User } from "lucide-react";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { enrollInCourse, registerStudent } from "@/lib/student-auth";
import {
  COUNTRY_PHONE_RULES,
  getCountryPhoneRule,
  getPasswordChecks,
  sanitizePhoneDigits,
  validatePhoneByCountry,
  validateRealEmail,
  validateStrongPassword,
} from "@/lib/auth-validation";

function StudentRegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const enrollSlug = searchParams.get("enroll");
  const refParam = searchParams.get("ref") || "";

  const [countryCode, setCountryCode] = useState("+91");
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    college: "",
    degree: "B.Com",
    password: "",
    referralCode: refParam.toUpperCase(),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const phoneRule = getCountryPhoneRule(countryCode);
  const passwordChecks = getPasswordChecks(form.password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    const phoneErr = validatePhoneByCountry(countryCode, form.phone);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    const emailErr = validateRealEmail(form.email, { isRegister: true });
    if (emailErr) {
      setError(emailErr);
      return;
    }
    const passErr = validateStrongPassword(form.password);
    if (passErr) {
      setError(passErr);
      return;
    }

    setLoading(true);
    try {
      await registerStudent({
        ...form,
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: `${countryCode} ${form.phone}`,
        referralCode: form.referralCode.trim().toUpperCase() || undefined,
      });
      if (enrollSlug) {
        window.location.assign(`/courses/${encodeURIComponent(enrollSlug)}/?enroll=1`);
        return;
      }
      window.location.assign("/student/dashboard/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      eyebrow="VLearnin Student Registration"
      title="Create Your Student Account"
      subtitle="Join practical certification tracks with guided video lessons, capstones, and verified certificates."
      heroImage="/images/hero-2.jpg"
      heroHeading="Learn by Building Real Industry Projects."
      heroDescription="Get instant access to structured modules, mentor feedback, and QR-verified VLearnin credentials."
    >
      <div className="space-y-4">
        {/* Visual Programme Highlights Strip */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { src: "/images/course-ai-commerce.jpg", label: "AI & Business" },
            { src: "/images/course-powerbi.jpg", label: "Power BI" },
            { src: "/images/course-financial-modelling.jpg", label: "Finance" },
          ].map((item) => (
            <div key={item.label} className="relative aspect-[16/10] rounded-[10px] overflow-hidden border border-[#E1E6EC]">
              <Image src={item.src} alt={item.label} fill className="object-cover" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#10264A]/90 to-transparent px-2 py-1">
                <span className="text-[10px] font-bold text-white">{item.label}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          {error && (
            <div className="p-3.5 rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#10264A] mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#718096] absolute left-3 top-3" />
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Aarav Sharma"
                    className="w-full pl-9 pr-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#10264A]">
                    Phone Number *
                  </label>
                  <span className="text-[11px] font-medium text-[#526477]">
                    {form.phone.length}/{phoneRule.maxDigits} ({phoneRule.code})
                  </span>
                </div>
                <div className="flex gap-2">
                  <select
                    aria-label="Country code"
                    value={countryCode}
                    onChange={(e) => {
                      const nextCode = e.target.value;
                      setCountryCode(nextCode);
                      setForm((prev) => ({
                        ...prev,
                        phone: sanitizePhoneDigits(prev.phone, nextCode),
                      }));
                    }}
                    className="px-2 py-2.5 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold text-[#10264A] bg-white shrink-0"
                  >
                    {COUNTRY_PHONE_RULES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <div className="relative flex-1">
                    <Phone className="w-4 h-4 text-[#718096] absolute left-3 top-3" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      required
                      value={form.phone}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          phone: sanitizePhoneDigits(e.target.value, countryCode),
                        })
                      }
                      placeholder={phoneRule.placeholder}
                      className="w-full pl-9 pr-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#10264A] mb-1">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#718096] absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="student@college.edu"
                  className="w-full pl-9 pr-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#10264A] mb-1">
                  College / Institution
                </label>
                <div className="relative">
                  <GraduationCap className="w-4 h-4 text-[#718096] absolute left-3 top-3" />
                  <input
                    value={form.college}
                    onChange={(e) => setForm({ ...form, college: e.target.value })}
                    placeholder="MES College, Bengaluru"
                    className="w-full pl-9 pr-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#10264A] mb-1">
                  Qualification / Degree
                </label>
                <select
                  value={form.degree}
                  onChange={(e) => setForm({ ...form, degree: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm bg-white"
                >
                  <option value="B.Com">B.Com</option>
                  <option value="BBA">BBA</option>
                  <option value="BCA">BCA</option>
                  <option value="MBA">MBA</option>
                  <option value="Working Professional">Working Professional</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#10264A] mb-1">
                Strong Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#718096] absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min 8 chars, upper, lower, number & symbol"
                  className="w-full pl-9 pr-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
              </div>
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                <span className={passwordChecks.minLength ? "text-[#15803D] font-semibold" : "text-[#718096]"}>
                  {passwordChecks.minLength ? "✓" : "•"} 8+ characters
                </span>
                <span className={passwordChecks.hasUpper ? "text-[#15803D] font-semibold" : "text-[#718096]"}>
                  {passwordChecks.hasUpper ? "✓" : "•"} 1 uppercase (A-Z)
                </span>
                <span className={passwordChecks.hasLower ? "text-[#15803D] font-semibold" : "text-[#718096]"}>
                  {passwordChecks.hasLower ? "✓" : "•"} 1 lowercase (a-z)
                </span>
                <span className={passwordChecks.hasNumber ? "text-[#15803D] font-semibold" : "text-[#718096]"}>
                  {passwordChecks.hasNumber ? "✓" : "•"} 1 number (0-9)
                </span>
                <span className={passwordChecks.hasSpecial ? "text-[#15803D] font-semibold" : "text-[#718096]"}>
                  {passwordChecks.hasSpecial ? "✓" : "•"} 1 special char (@#$)
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#10264A] mb-1">
                Student / Partner Referral Code <span className="font-normal text-[#718096]">(Optional)</span>
              </label>
              <input
                value={form.referralCode}
                onChange={(e) => setForm({ ...form, referralCode: e.target.value.toUpperCase() })}
                placeholder="e.g. VL-REF-0001 or VL-VENDOR01"
                className="w-full px-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm font-mono uppercase text-[#10264A]"
              />
              <p className="text-[11px] text-[#718096] mt-1">
                Have another student&apos;s Reference ID? Enter it here to link your referral.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-[12px] bg-[#17324D] hover:bg-[#10264A] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>{loading ? "Creating Account..." : "Create Student Account"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-3 border-t border-[#E1E6EC] flex items-center justify-between text-xs text-[#526477]">
            <span>Already registered?</span>
            <Link href="/student/login" className="font-semibold text-[#2463A6] hover:underline">
              Sign in →
            </Link>
          </div>
        </div>
      </div>
    </AuthSplitLayout>
  );
}

export default function StudentRegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF9F6]" />}>
      <StudentRegisterContent />
    </Suspense>
  );
}
