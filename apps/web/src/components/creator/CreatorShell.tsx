"use client";

import React, { useEffect, useState } from "react";
import Link from "@/components/SafeLink";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  PlusCircle,
  X,
} from "lucide-react";
import { VlearninLogo } from "@/components/VlearninLogo";
import { creatorFetch, CreatorProfile, logoutCreator } from "@/lib/creator-auth";

export function CreatorStatusBadge({ status }: { status: string }) {
  const s = (status || "").toUpperCase();
  let cls = "bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]";
  if (["APPROVED", "PUBLISHED", "ACTIVE"].includes(s)) {
    cls = "bg-[#ECFDF3] text-[#15803D] border-[#BBF7D0]";
  } else if (["SUBMITTED_FOR_REVIEW", "UNDER_REVIEW"].includes(s)) {
    cls = "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]";
  } else if (["CHANGES_REQUESTED", "PENDING_VERIFICATION", "APPLICATION_PENDING"].includes(s)) {
    cls = "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]";
  } else if (["REJECTED", "SUSPENDED"].includes(s)) {
    cls = "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]";
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${cls}`}>
      {s.replace(/_/g, " ")}
    </span>
  );
}

const CREATOR_NAV = [
  { href: "/creator/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/creator/courses", label: "Course Studio", icon: PlusCircle },
  { href: "/creator/submissions", label: "Submissions & Feedback", icon: FileCheck2 },
];

export function CreatorShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: (ctx: { creator: CreatorProfile; data: any; reload: () => Promise<void> }) => React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const load = async () => {
    try {
      const res = await creatorFetch("/creator/dashboard");
      if (!res?.creator) {
        window.location.replace("/creator/login/");
        return;
      }
      setData(res);
      setLoading(false);
    } catch {
      router.replace("/creator/login");
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const handleLogout = async () => {
    await logoutCreator();
    window.location.assign("/creator/login/");
  };

  if (loading || !data?.creator) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#2463A6] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#526477] font-medium">Loading VLearnin Creator Studio...</p>
        </div>
      </div>
    );
  }

  const creator: CreatorProfile = data.creator;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#10264A] flex flex-col lg:flex-row">
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-white border-r border-[#E1E6EC] shrink-0">
        <div className="p-6 border-b border-[#E1E6EC]">
          <a href="/" className="inline-block">
            <VlearninLogo variant="dark" compact showTagline={false} />
          </a>
          <p className="mt-2 text-[11px] font-nav font-bold uppercase tracking-wider text-[#2463A6]">
            Creator Studio
          </p>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {CREATOR_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
            return (
              <a
                key={item.href}
                href={`${item.href.replace(/\/$/, "")}/`}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#F1F6FB] text-[#2463A6] font-semibold border border-[#D8E2EE]"
                    : "text-[#526477] hover:bg-[#FAF9F6] hover:text-[#10264A]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </a>
            );
          })}
          <div className="pt-4 mt-4 border-t border-[#E1E6EC]">
            <a
              href="/courses/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-xs font-semibold text-[#526477] hover:bg-[#FAF9F6]"
            >
              <BookOpen className="w-4 h-4 text-[#C49A59]" />
              <span>Public Catalogue</span>
            </a>
          </div>
        </nav>

        <div className="p-4 border-t border-[#E1E6EC] space-y-3">
          <div className="px-3 py-2 bg-[#FAF9F6] rounded-[12px] border border-[#E1E6EC]">
            <p className="text-xs font-bold text-[#10264A] truncate">{creator.fullName}</p>
            <p className="text-[11px] text-[#2463A6] truncate">{creator.creatorCode}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-[10px] text-sm font-medium text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-[#E1E6EC] px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg border border-[#E1E6EC]"
              aria-label="Toggle Creator Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-[#10264A] truncate">{title}</h1>
              {subtitle && <p className="text-xs text-[#526477] truncate hidden sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/creator/submissions/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[11px] font-semibold text-[#B45309]"
            >
              <MessageSquareWarning className="w-3.5 h-3.5" />
              <span>{data.stats?.changesRequested || 0} Feedback</span>
            </a>
            <span className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F1F6FB] border border-[#D8E2EE] text-xs font-semibold text-[#10264A]">
              {creator.fullName}
            </span>
          </div>
        </header>

        {mobileOpen && (
          <div className="lg:hidden bg-white border-b border-[#E1E6EC] px-4 py-3 space-y-1">
            {CREATOR_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.href}
                  href={`${item.href.replace(/\/$/, "")}/`}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#10264A]"
                >
                  <Icon className="w-4 h-4 text-[#2463A6]" />
                  <span>{item.label}</span>
                </a>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#B91C1C]"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {children({ creator, data, reload: load })}
        </main>
      </div>
    </div>
  );
}
