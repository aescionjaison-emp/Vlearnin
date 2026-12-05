"use client";

import React, { Suspense, useState } from "react";
import Link from "@/components/SafeLink";
import { useSearchParams } from "next/navigation";
import { Mail, Lock, ArrowLeft } from "lucide-react";
import { VlearninLogo } from "@/components/VlearninLogo";
import { studentFetch } from "@/lib/student-auth";

function ForgotPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const res = await studentFetch<{ message: string }>("/student/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const res = await studentFetch<{ message: string }>("/student/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, newPassword }),
      });
      setMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col justify-center py-12 px-4">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-block">
            <VlearninLogo variant="dark" showTagline />
          </Link>
          <h1 className="text-2xl font-bold text-[#10264A]">
            {token ? "Set a New Password" : "Reset Your Password"}
          </h1>
        </div>

        <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 sm:p-8 shadow-sm space-y-4">
          {message && (
            <div className="p-3.5 rounded-[10px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-medium text-[#15803D]">
              {message}
            </div>
          )}
          {error && (
            <div className="p-3.5 rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          {token ? (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#10264A] mb-1">
                  New Password (min 8 characters)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#718096] absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-[12px] bg-[#17324D] text-white text-sm font-semibold cursor-pointer"
              >
                {loading ? "Updating..." : "Update Password"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#10264A] mb-1">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#718096] absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-[12px] bg-[#17324D] text-white text-sm font-semibold cursor-pointer"
              >
                {loading ? "Sending..." : "Send Reset Instructions"}
              </button>
            </form>
          )}

          <Link
            href="/student/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2463A6] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Student Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function StudentForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF9F6]" />}>
      <ForgotPasswordContent />
    </Suspense>
  );
}
