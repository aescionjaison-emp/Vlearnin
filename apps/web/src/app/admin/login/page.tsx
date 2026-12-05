"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Mail, RefreshCw, ShieldCheck } from "lucide-react";
import { VlearninLogo } from "@/components/VlearninLogo";
import { requestAdminOtp, verifyAdminOtp } from "@/lib/admin-auth";

export default function AdminLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");
    try {
      const res = await requestAdminOtp(email);
      setInfo(res.message);
      setCooldown(res.cooldownSeconds || 60);
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send verification code");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await verifyAdminOtp(email, otp);
      router.push("/admin/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid or expired verification code");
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
            VLearnin Admin Management System
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#10264A]">
            Administrator OTP Sign-In
          </h1>
          <p className="text-sm text-[#526477]">
            Authorized VLearnin administrators sign in with a single-use 6-digit email verification code.
          </p>
        </div>

        <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 sm:p-8 shadow-sm space-y-5">
          {info && (
            <div className="p-3.5 rounded-[10px] bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-medium text-[#1D4ED8]">
              {info}
            </div>
          )}
          {error && (
            <div className="p-3.5 rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          {step === "email" ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#10264A] mb-1.5">
                  Authorized Administrator Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#718096] absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@vlearnin.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-[10px] border border-[#D8E2EE] text-sm text-[#10264A] focus:outline-none focus:border-[#2463A6]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-[12px] bg-[#17324D] hover:bg-[#10264A] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <span>{loading ? "Sending Code..." : "Send 6-Digit Verification Code"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-3 rounded-[10px] bg-[#FAF9F6] border border-[#E1E6EC] flex items-center justify-between text-xs">
                <span className="text-[#526477] truncate">{email}</span>
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setOtp("");
                    setError("");
                  }}
                  className="text-[#2463A6] font-semibold hover:underline shrink-0 ml-2 cursor-pointer"
                >
                  Change
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#10264A] mb-1.5">
                  6-Digit Verification Code (Expires in 5 minutes)
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#718096] absolute left-3.5 top-3" />
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="000000"
                    className="w-full pl-10 pr-4 py-2.5 rounded-[10px] border border-[#D8E2EE] text-lg font-mono tracking-[0.35em] text-[#10264A] focus:outline-none focus:border-[#2463A6]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full py-3 px-4 rounded-[12px] bg-[#17324D] hover:bg-[#10264A] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <span>{loading ? "Verifying..." : "Verify & Open Admin Portal"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-between text-xs pt-2">
                <span className="text-[#526477]">Didn&apos;t receive the code?</span>
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={handleRequestOtp}
                  className="inline-flex items-center gap-1 font-semibold text-[#2463A6] hover:underline disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{cooldown > 0 ? `Resend in ${cooldown}s` : "Resend Code"}</span>
                </button>
              </div>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-[#718096] flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#2463A6]" />
          <span>SHA-256 Single-Use OTP · RBAC Protected · Audit Logged</span>
        </p>
      </div>
    </div>
  );
}
