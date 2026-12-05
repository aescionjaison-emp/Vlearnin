"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail, ShieldCheck, UserCheck } from "lucide-react";
import { VlearninLogo } from "@/components/VlearninLogo";
import { loginAdminPassword } from "@/lib/admin-auth";

const DEMO_ACCOUNTS = [
  {
    label: "Super Admin",
    email: "admin@vlearnin.com",
    password: "Admin@2026",
    desc: "Full platform, RBAC, certificates, backup & editor access",
  },
  {
    label: "Content Creator",
    email: "creator@vlearnin.com",
    password: "Creator@2026",
    desc: "Courses, batches, mentors, visual editor & certificates",
  },
];

export default function AdminLoginPage() {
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
      await loginAdminPassword(email, password);
      router.push("/admin/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (accEmail: string, accPassword: string) => {
    setEmail(accEmail);
    setPassword(accPassword);
    setLoading(true);
    setError("");
    try {
      await loginAdminPassword(accEmail, accPassword);
      router.push("/admin/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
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
            VLearnin Admin &amp; Creator Portal
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#10264A]">
            Administrator Sign-In
          </h1>
          <p className="text-sm text-[#526477]">
            Sign in with your Admin or Creator ID and password.
          </p>
        </div>

        <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 sm:p-8 shadow-sm space-y-5">
          {error && (
            <div className="p-3.5 rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#10264A] mb-1.5">
                Admin / Creator Email ID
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
              <span>{loading ? "Signing in..." : "Sign In to Admin Portal"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Demo Access Credentials */}
          <div className="pt-4 border-t border-[#E1E6EC] space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#2463A6] flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Demo Credentials (Click to Sign In)</span>
            </p>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => quickLogin(acc.email, acc.password)}
                  className="text-left p-3 rounded-[10px] bg-[#FAF9F6] hover:bg-[#F1F6FB] border border-[#E1E6EC] hover:border-[#2463A6] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#10264A]">{acc.label}</span>
                    <span className="text-[11px] font-semibold text-[#2463A6]">
                      Sign in →
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-[#526477] mt-0.5">
                    ID: {acc.email} · Pass: {acc.password}
                  </p>
                  <p className="text-[10px] text-[#718096] mt-0.5">{acc.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-[#718096] flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#2463A6]" />
          <span>VLearnin Demo Mode · RBAC Enabled</span>
        </p>
      </div>
    </div>
  );
}
