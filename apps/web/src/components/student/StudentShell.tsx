"use client";

import React, { useEffect, useState } from "react";
import Link from "@/components/SafeLink";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  Bell,
  BookOpen,
  ClipboardList,
  Compass,
  Hash,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  User,
  Users,
  X,
} from "lucide-react";
import { VlearninLogo } from "@/components/VlearninLogo";
import {
  getStudentMe,
  logoutStudent,
  studentFetch,
  StudentProfile,
} from "@/lib/student-auth";

export function StudentStatusBadge({ status }: { status: string }) {
  const s = (status || "").toUpperCase();
  let cls = "bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]";
  if (["ACTIVE", "COMPLETED", "VALID"].includes(s)) {
    cls = "bg-[#ECFDF3] text-[#15803D] border-[#BBF7D0]";
  } else if (["REGISTERED", "UPCOMING", "OPEN"].includes(s)) {
    cls = "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]";
  } else if (["PENDING", "PENDING_VERIFICATION", "FOLLOW_UP"].includes(s)) {
    cls = "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]";
  } else if (["REVOKED", "SUSPENDED", "CANCELLED", "DROPPED", "ARCHIVED"].includes(s)) {
    cls = "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]";
  }
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${cls}`}
    >
      {s.replace(/_/g, " ")}
    </span>
  );
}

const NAV_ITEMS = [
  { href: "/student/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/student/courses", label: "My Courses", icon: BookOpen },
  { href: "/student/enquiries", label: "My Enquiries", icon: MessageSquare },
  { href: "/student/trainees", label: "Trainee Lists", icon: Users },
  { href: "/student/enrolments", label: "My Enrolments", icon: ClipboardList },
  { href: "/student/profile", label: "My Profile", icon: User },
  { href: "/student/certificates", label: "Certificates", icon: Award },
  { href: "/student/reference", label: "My Reference ID", icon: Hash },
];

export function StudentShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: (ctx: { student: StudentProfile; refreshStudent: () => Promise<void> }) => React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadMe = async () => {
    const me = await getStudentMe();
    if (!me?.student) {
      window.location.replace(`/student/login/?redirect=${encodeURIComponent(pathname || "/student/dashboard/")}`);
      return;
    }
    setStudent(me.student);
    setUnreadCount(me.unreadNotifications || 0);
    setLoading(false);
  };

  useEffect(() => {
    loadMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const toggleNotifications = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) {
      try {
        const res = await studentFetch<{ notifications: any[] }>("/student/notifications");
        setNotifications(res.notifications || []);
      } catch {
        // ignore
      }
    }
  };

  const markAllRead = async () => {
    try {
      await studentFetch("/student/notifications/read-all", { method: "POST" });
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await logoutStudent();
    window.location.assign("/student/login/");
  };

  if (loading || !student) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#2463A6] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#526477] font-medium">Loading VLearnin Student Portal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#10264A] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-white border-r border-[#E1E6EC] shrink-0">
        <div className="p-6 border-b border-[#E1E6EC]">
          <a href="/" className="inline-block">
            <VlearninLogo variant="dark" compact showTagline={false} />
          </a>
          <p className="mt-2 text-[11px] font-nav font-bold uppercase tracking-wider text-[#2463A6]">
            Student Portal
          </p>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {NAV_ITEMS.map((item) => {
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
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-sm font-medium text-[#526477] hover:bg-[#FAF9F6] hover:text-[#10264A]"
            >
              <Compass className="w-4 h-4 shrink-0 text-[#C49A59]" />
              <span>Explore Programmes</span>
            </a>
          </div>
        </nav>

        <div className="p-4 border-t border-[#E1E6EC] space-y-3">
          <div className="px-3 py-2 bg-[#FAF9F6] rounded-[12px] border border-[#E1E6EC]">
            <p className="text-xs font-bold text-[#10264A] truncate">{student.fullName}</p>
            <p className="text-[11px] text-[#526477] truncate">{student.studentCode}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-[10px] text-sm font-medium text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="bg-white border-b border-[#E1E6EC] px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg border border-[#E1E6EC] text-[#10264A]"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-[#10264A] truncate">{title}</h1>
              {subtitle && <p className="text-xs text-[#526477] truncate hidden sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                type="button"
                onClick={toggleNotifications}
                className="relative p-2 rounded-full border border-[#E1E6EC] hover:bg-[#FAF9F6] text-[#10264A] cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#2463A6] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E1E6EC] rounded-[14px] shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E1E6EC] flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#10264A]">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-xs text-[#2463A6] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E1E6EC]">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-[#526477]">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3.5 text-xs ${n.isRead ? "bg-white" : "bg-[#F1F6FB]"}`}
                        >
                          <p className="font-semibold text-[#10264A]">{n.title}</p>
                          <p className="text-[#526477] mt-0.5">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <a
              href="/student/profile/"
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F1F6FB] border border-[#D8E2EE] text-xs font-semibold text-[#10264A]"
            >
              <span className="w-2 h-2 rounded-full bg-[#15803D]" />
              <span>{student.fullName}</span>
            </a>
          </div>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-[#E1E6EC] px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.href}
                  href={`${item.href.replace(/\/$/, "")}/`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#10264A] hover:bg-[#FAF9F6]"
                >
                  <Icon className="w-4 h-4 text-[#2463A6]" />
                  <span>{item.label}</span>
                </a>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {children({ student, refreshStudent: loadMe })}
        </main>
      </div>
    </div>
  );
}
