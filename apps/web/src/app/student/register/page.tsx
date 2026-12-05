"use client";

import React, { Suspense, useState } from "react";
import Link from "@/components/SafeLink";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, GraduationCap, Lock, Mail, Phone, User } from "lucide-react";
import { VlearninLogo } from "@/components/VlearninLogo";
import { enrollInCourse, registerStudent } from "@/lib/student-auth";

function StudentRegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const enrollSlug = searchParams.get("enroll");

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    college: "",
    degree: "B.Com",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await registerStudent(form);
      if (enrollSlug) {
        try {
          await enrollInCourse({ courseSlug: enrollSlug });
          window.location.assign("/student/courses/");
          return;
        } catch {
          // continue
        }
      }
      window.location.assign("/student/dashboard/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-lg w-full mx-auto space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-block">
            <VlearninLogo variant="dark" showTagline />
          </Link>
          <p className="text-xs font-nav font-bold uppercase tracking-widest text-[#2463A6]">
            VLearnin Student Registration
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#10264A]">
            Create Your Student Account
          </h1>
        </div>

        <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 sm:p-8 shadow-sm space-y-4">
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
                <label className="block text-xs font-semibold text-[#10264A] mb-1">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#718096] absolute left-3 top-3" />
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98450 00000"
                    className="w-full pl-9 pr-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                  />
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
                Password (min 8 characters) *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#718096] absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Create a strong password"
                  className="w-full pl-9 pr-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                />
              </div>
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
              Sign in â†’
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StudentRegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF9F6]" />}>
      <StudentRegisterContent />
    </Suspense>
  );
}
