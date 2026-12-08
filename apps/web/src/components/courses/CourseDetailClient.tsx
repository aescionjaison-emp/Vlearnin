"use client";

import React, { useEffect, useState } from "react";
import Link from "@/components/SafeLink";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  GraduationCap,
  Layers,
  MapPin,
  Wrench,
} from "lucide-react";
import { OfficialCourseSeed } from "@vlearnin/shared";
import { useLeadModal } from "@/components/LeadModalProvider";
import { enrollInCourse, getStudentMe } from "@/lib/student-auth";
import { validatePublicDiscountOrReferral } from "@/lib/demo-store";

export function CourseDetailClient({
  course,
  relatedCourses,
}: {
  course: OfficialCourseSeed;
  relatedCourses: OfficialCourseSeed[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openDemoModal, openBrochureModal } = useLeadModal();
  const [openModule, setOpenModule] = useState<number>(1);
  const [enrolling, setEnrolling] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [promoError, setPromoError] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    title: string;
    discountAmount: number;
    finalFee: number;
  } | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [enrollStatus, setEnrollStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const originalFee = Number((course as any).feeAmount ?? 5000);
  const discountAmount = appliedPromo?.discountAmount ?? 0;
  const finalFee = Math.max(0, originalFee - discountAmount);

  useEffect(() => {
    if (searchParams.get("enroll") === "1") {
      getStudentMe().then((me) => {
        if (me?.student) setCheckoutOpen(true);
      });
    }
  }, [searchParams]);

  const handlePortalRegister = async () => {
    setEnrollStatus(null);
    const me = await getStudentMe();
    if (!me?.student) {
      window.location.assign(
        `/student/login/?redirect=${encodeURIComponent(`/courses/${course.slug}/?enroll=1`)}&enroll=${encodeURIComponent(course.slug)}`,
      );
      return;
    }
    setCheckoutOpen(true);
  };

  const handleApplyPromo = () => {
    setPromoError("");
    try {
      const res = validatePublicDiscountOrReferral(promoCode, (course as any).id || course.slug, originalFee);
      setAppliedPromo({
        code: res.code,
        title: res.title,
        discountAmount: res.discountAmount,
        finalFee: res.finalFee,
      });
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err instanceof Error ? err.message : "Invalid code");
    }
  };

  const handleConfirmEnrollment = async () => {
    if (finalFee > 0 && !paymentConfirmed) {
      setEnrollStatus({
        type: "error",
        message: "Please confirm payment verification to activate your paid enrollment.",
      });
      return;
    }
    setEnrolling(true);
    setEnrollStatus(null);
    try {
      const res = await enrollInCourse({
        courseSlug: course.slug,
        discountCode: appliedPromo?.code,
        paymentVerified: finalFee === 0 || paymentConfirmed,
      } as any);
      setCheckoutOpen(false);
      setEnrollStatus({
        type: "success",
        message: res.message || `Successfully enrolled in ${course.title}.`,
      });
    } catch (err) {
      setEnrollStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Could not complete enrollment.",
      });
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <div className="bg-white">
      {/* Course Hero */}
      <section className="bg-[#10264A] text-white py-14 lg:py-20 border-b-4 border-[#C49A59]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="text-xs font-nav text-white/70 mb-6 flex items-center gap-2">
            <Link href="/" className="hover:text-white">Home</Link>
            <span>/</span>
            <Link href="/courses" className="hover:text-white">Courses</Link>
            <span>/</span>
            <span className="text-[#C49A59]">{course.title}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold leading-tight">
                {course.title}
              </h1>
              <p className="text-base text-white/85 leading-relaxed">{course.summary}</p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
                <div className="bg-white/10 p-3.5 border border-white/15 rounded-[15px]">
                  <p className="font-nav text-[10px] uppercase tracking-wider text-[#C49A59]">Duration</p>
                  <p className="text-sm font-semibold mt-1">{course.durationHours} Hours (5 Modules)</p>
                </div>
                <div className="bg-white/10 p-3.5 border border-white/15 rounded-[15px]">
                  <p className="font-nav text-[10px] uppercase tracking-wider text-[#C49A59]">Delivery Modes</p>
                  <p className="text-sm font-semibold mt-1">Rajajinagar / Live / Campus</p>
                </div>
                <div className="bg-white/10 p-3.5 border border-white/15 col-span-2 sm:col-span-1 rounded-[15px]">
                  <p className="font-nav text-[10px] uppercase tracking-wider text-[#C49A59]">Programme Fee</p>
                  <p className="text-sm font-semibold mt-1">Request Fee Details</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3.5 pt-3">
                <button
                  type="button"
                  disabled={enrolling}
                  onClick={handlePortalRegister}
                  className="btn-gold px-6 py-3.5 text-xs sm:text-sm uppercase tracking-wider disabled:opacity-60 cursor-pointer"
                >
                  {enrolling ? "Registering..." : "Register for Course"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openDemoModal({
                      preselectedProgramme: course.title,
                      sourcePage: `/courses/${course.slug}`,
                    })
                  }
                  className="border border-white/70 hover:bg-white hover:text-[#10264A] text-white font-nav font-semibold px-6 py-3.5 text-xs sm:text-sm uppercase tracking-wider transition-colors rounded-[15px] cursor-pointer"
                >
                  Book Free Demo
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openBrochureModal({
                      preselectedProgramme: course.title,
                      brochureType: "course",
                      brochureSlug: course.slug,
                    })
                  }
                  className="border border-white/50 hover:bg-white hover:text-[#10264A] text-white font-nav font-semibold px-5 py-3.5 text-xs sm:text-sm uppercase tracking-wider inline-flex items-center gap-2 transition-colors rounded-[15px] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Syllabus PDF
                </button>
              </div>
              {checkoutOpen && (
                <div className="mt-4 p-5 rounded-[16px] bg-white text-[#10264A] border-2 border-[#C49A59] space-y-4 shadow-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold">Confirm Course Enrollment</h3>
                    <button type="button" onClick={() => setCheckoutOpen(false)} className="text-xs text-[#526477] underline cursor-pointer">
                      Close
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <input
                      placeholder="Discount or Vendor Referral Code (e.g. VLEARNIN20)"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      className="flex-1 px-3 py-2 rounded-lg border border-[#D8E2EE] text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="px-4 py-2 rounded-lg bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                  {promoError && <p className="text-xs text-[#B91C1C] font-medium">{promoError}</p>}
                  {appliedPromo && (
                    <p className="text-xs text-[#15803D] font-semibold">
                      Applied: {appliedPromo.title} (-₹{appliedPromo.discountAmount.toLocaleString("en-IN")})
                    </p>
                  )}

                  <div className="p-3 rounded-lg bg-[#FAF9F6] border border-[#E1E6EC] text-xs space-y-1">
                    <div className="flex justify-between">
                      <span>Original Course Fee</span>
                      <span>₹{originalFee.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between text-[#15803D]">
                      <span>Discount</span>
                      <span>-₹{discountAmount.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between font-bold text-sm pt-1 border-t border-[#E1E6EC]">
                      <span>Final Payable Fee</span>
                      <span>₹{finalFee.toLocaleString("en-IN")}</span>
                    </div>
                  </div>

                  {finalFee > 0 && (
                    <label className="flex items-center gap-2 text-xs font-medium text-[#10264A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={paymentConfirmed}
                        onChange={(e) => setPaymentConfirmed(e.target.checked)}
                      />
                      <span>I confirm fee payment verification of ₹{finalFee.toLocaleString("en-IN")} to activate course access.</span>
                    </label>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={enrolling}
                      onClick={handleConfirmEnrollment}
                      className="px-5 py-2.5 rounded-[10px] bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      {enrolling ? "Enrolling..." : "Confirm Enrollment"}
                    </button>
                  </div>
                </div>
              )}

              {enrollStatus && (
                <div
                  className={`mt-3 p-3.5 rounded-[12px] text-sm flex items-center justify-between gap-3 ${
                    enrollStatus.type === "success"
                      ? "bg-[#ECFDF3] text-[#15803D] border border-[#BBF7D0]"
                      : "bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]"
                  }`}
                >
                  <span>{enrollStatus.message}</span>
                  {enrollStatus.type === "success" && (
                    <Link
                      href="/student/courses"
                      className="font-semibold underline whitespace-nowrap"
                    >
                      View in Student Portal â†’
                    </Link>
                  )}
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] w-full border-2 border-[#C49A59]/60 overflow-hidden shadow-2xl rounded-[15px]">
                <Image
                  src={course.image}
                  alt={course.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content + Sticky Enquiry Sidebar */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left 8 Columns */}
          <div className="lg:col-span-8 space-y-12">
            {/* Overview & Ideal Audience */}
            <div className="space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#10264A]">Programme Overview</h2>
              <p className="text-base text-[#526477] leading-relaxed">{course.overview}</p>
              <div className="p-5 bg-[#FAF9F6] border-l-4 border-[#10264A] flex items-start gap-3 rounded-[15px]">
                <GraduationCap className="w-5 h-5 text-[#10264A] shrink-0 mt-0.5" />
                <div>
                  <p className="font-nav text-xs font-bold uppercase tracking-wider text-[#10264A]">
                    Ideal For
                  </p>
                  <p className="text-sm text-[#10264A] mt-1">{course.idealFor}</p>
                </div>
              </div>
            </div>

            {/* Tools Covered */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-[#10264A] flex items-center gap-2.5">
                <Wrench className="w-5 h-5 text-[#C49A59]" />
                Tools &amp; Platforms Covered
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {course.tools.map((tool) => (
                  <span
                    key={tool}
                    className="font-nav text-xs font-semibold bg-[#FAF9F6] text-[#10264A] border border-[#E1E6EC] px-4 py-2 rounded-[15px]"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>

            {/* 5-Module Expandable Syllabus */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-[#10264A] flex items-center gap-2.5">
                  <BookOpen className="w-5 h-5 text-[#10264A]" />
                  Five-Module Curriculum (30 Hours)
                </h2>
              </div>

              <div className="border border-[#E1E6EC] divide-y divide-[#E1E6EC] rounded-[15px]">
                {course.modules.map((mod) => {
                  const isOpen = openModule === mod.moduleNumber;
                  return (
                    <div key={mod.moduleNumber} className="bg-white">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setOpenModule(isOpen ? 0 : mod.moduleNumber)
                        }
                        className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#FAF9F6] transition-colors"
                      >
                        <div>
                          <span className="font-nav text-[11px] font-bold uppercase tracking-wider text-[#10264A]">
                            Module {mod.moduleNumber} â€¢ {mod.durationHours} Hours
                          </span>
                          <h3 className="text-base sm:text-lg font-bold text-[#10264A] mt-0.5">
                            {mod.title}
                          </h3>
                        </div>
                        <ChevronDown
                          className={`w-5 h-5 text-[#10264A] shrink-0 transition-transform duration-200 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-6 pb-5 pt-1 bg-[#FAF9F6]/60 space-y-3">
                          <p className="text-sm text-[#526477]">{mod.summary}</p>
                          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {mod.topics.map((topic) => (
                              <li
                                key={topic}
                                className="text-sm text-[#10264A] flex items-start gap-2"
                              >
                                <CheckCircle2 className="w-4 h-4 text-[#C49A59] shrink-0 mt-0.5" />
                                <span>{topic}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Key Learning Outcomes */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-[#10264A]">Key Learning Outcomes</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {course.outcomes.map((outcome) => (
                  <div
                    key={outcome}
                    className="p-4 border border-[#E1E6EC] bg-[#FAF9F6] flex items-start gap-3 rounded-[15px]"
                  >
                    <CheckCircle2 className="w-5 h-5 text-[#10264A] shrink-0 mt-0.5" />
                    <p className="text-sm text-[#10264A] leading-relaxed">{outcome}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Capstone Project */}
            <div className="bg-[#10264A] text-white p-7 border-l-4 border-[#C49A59] space-y-3 rounded-[15px]">
              <div className="flex items-center gap-2 text-[#C49A59] font-nav text-xs font-bold uppercase tracking-wider">
                <Award className="w-4 h-4" />
                <span>Practical Capstone &amp; Assessment</span>
              </div>
              <h3 className="text-xl font-bold">{course.capstoneTitle}</h3>
              <p className="text-sm text-white/80 leading-relaxed">{course.capstoneDescription}</p>
            </div>

            {/* Career Pathways */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-[#10264A] flex items-center gap-2.5">
                <Briefcase className="w-5 h-5 text-[#C49A59]" />
                Potential Career Pathways
              </h2>
              <div className="flex flex-wrap gap-3">
                {course.careerPathways.map((role) => (
                  <span
                    key={role}
                    className="font-nav text-xs font-bold text-[#10264A] bg-white border border-[#10264A] px-4 py-2 rounded-[15px]"
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right 4 Columns â€” Sticky Course Enquiry Card */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 border border-[#E1E6EC] bg-[#FAF9F6] p-6 space-y-5 shadow-md rounded-[15px]">
              <div className="border-b border-[#E1E6EC] pb-4">
                <h3 className="text-xl font-bold text-[#10264A]">
                  Enquire About This Programme
                </h3>
              </div>

              <ul className="space-y-3 text-sm text-[#10264A]">
                <li className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[#C49A59]" />
                  <span>{course.durationLabel}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Layers className="w-4 h-4 text-[#10264A]" />
                  <span>Weekday Morning / Evening / Weekend / Online</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-[#C49A59]" />
                  <span>6th Block, Rajajinagar, Bengaluru</span>
                </li>
              </ul>

              <div className="p-3.5 bg-white border border-[#E1E6EC] text-xs text-[#526477] rounded-[15px]">
                <strong className="text-[#10264A] block font-nav uppercase tracking-wider mb-1">
                  Fee Structure
                </strong>
                Request Fee Details via our admissions desk for current cohort schedules and student offers.
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() =>
                    openDemoModal({
                      preselectedProgramme: course.title,
                      sourcePage: `/courses/${course.slug}-sidebar`,
                    })
                  }
                  className="btn-gold w-full py-3.5 text-xs uppercase tracking-wider"
                >
                  Book Free Demo &amp; Request Fees
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openBrochureModal({
                      preselectedProgramme: course.title,
                      brochureType: "course",
                      brochureSlug: course.slug,
                    })
                  }
                  className="btn-navy w-full py-3 text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Download Syllabus PDF
                </button>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Related Programmes */}
      {relatedCourses.length > 0 && (
        <section className="py-16 bg-[#FAF9F6] border-t border-[#E1E6EC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-[#10264A] mb-8">Related Certification Programmes</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedCourses.map((rc) => (
                <Link
                  key={rc.slug}
                  href={`/courses/${rc.slug}`}
                  className="bg-white border border-[#E1E6EC] p-6 hover:border-[#10264A] rounded-[15px] transition-colors"
                >
                  <span className="font-nav text-[10px] font-bold uppercase tracking-wider text-[#10264A]">
                    {rc.categoryName}
                  </span>
                  <h3 className="text-lg font-bold text-[#10264A] mt-2">{rc.title}</h3>
                  <p className="text-xs text-[#526477] mt-2">{rc.durationLabel}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
