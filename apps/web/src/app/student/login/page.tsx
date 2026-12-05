"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Lock, Mail, ShieldCheck } from "lucide-react";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { VlearninLogo } from "@/components/VlearninLogo";
import { auth } from "@/lib/firebase";
import {
  enrollInCourse,
  loginStudent,
  loginStudentGoogle,
} from "@/lib/student-auth";

function StudentLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get("redirect") || "/student/dashboard";
  const enrollSlug = searchParams.get("enroll");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const postAuthRedirect = async () => {
    if (enrollSlug) {
      try {
        await enrollInCourse({ courseSlug: enrollSlug });
        router.push("/student/courses");
        return;
      } catch {
        // continue to redirect
      }
    }
    router.push(redirectPath);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await loginStudent(email, password);
      await postAuthRedirect();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    setError("");
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();
      await loginStudentGoogle(idToken);
      await postAuthRedirect();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Google Sign-In could not be completed. Please try email login.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center space-y-3">
          <Link href="/" className="inline-block">
            <VlearninLogo variant="dark" showTagline />
          </Link>
          <p className="text-xs font-nav font-bold uppercase tracking-widest text-[#2463A6]">
            VLearnin Student Portal
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#10264A]">
            Sign in to Your Learning Portal
          </h1>
          <p className="text-sm text-[#526477]">
            Access your registered courses, batch schedules, mentors, and verified certificates.
          </p>
        </div>

        <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 sm:p-8 shadow-sm space-y-5">
          {error && (
            <div className="p-3.5 rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogle}
            className="w-full py-2.5 px-4 rounded-[12px] border border-[#D8E2EE] bg-white hover:bg-[#F7F8FA] text-sm font-semibold text-[#10264A] flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-[#E1E6EC]" />
            <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-[#718096]">
              or sign in with email
            </span>
            <div className="flex-grow border-t border-[#E1E6EC]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#10264A] mb-1.5">
                Student Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#718096] absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm text-[#10264A] focus:outline-none focus:border-[#2463A6]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-[#10264A]">
                  Password
                </label>
                <Link
                  href="/student/forgot-password"
                  className="text-xs text-[#2463A6] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#718096] absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm text-[#10264A] focus:outline-none focus:border-[#2463A6]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-[12px] bg-[#17324D] hover:bg-[#10264A] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>{loading ? "Signing in..." : "Sign In to Student Portal"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-3 border-t border-[#E1E6EC] space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={async () => {
                setEmail("student@vlearnin.com");
                setPassword("Student@2026");
                setLoading(true);
                setError("");
                try {
                  await loginStudent("student@vlearnin.com", "Student@2026");
                  await postAuthRedirect();
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Demo login failed");
                } finally {
                  setLoading(false);
                }
              }}
              className="w-full text-left p-3 rounded-[10px] bg-[#FAF9F6] hover:bg-[#F1F6FB] border border-[#E1E6EC] hover:border-[#2463A6] transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#10264A]">Demo Student Account</span>
                <span className="text-[11px] font-semibold text-[#2463A6]">Sign in →</span>
              </div>
              <p className="text-[11px] font-mono text-[#526477] mt-0.5">
                ID: student@vlearnin.com · Pass: Student@2026
              </p>
            </button>

            <div className="flex items-center justify-between text-xs text-[#526477]">
              <span>New to VLearnin?</span>
              <Link
                href={
                  enrollSlug
                    ? `/student/register?enroll=${encodeURIComponent(enrollSlug)}`
                    : "/student/register"
                }
                className="font-semibold text-[#2463A6] hover:underline"
              >
                Create Student Account →
              </Link>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-[#718096] flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#2463A6]" />
          <span>Protected by VLearnin Session Security</span>
        </p>
      </div>
    </div>
  );
}

export default function StudentLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF9F6]" />}>
      <StudentLoginContent />
    </Suspense>
  );
}
