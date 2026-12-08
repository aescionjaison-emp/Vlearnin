"use client";

import React from "react";
import Link from "@/components/SafeLink";
import Image from "next/image";
import { ShieldCheck } from "lucide-react";
import { VlearninLogo } from "@/components/VlearninLogo";

export function AuthSplitLayout({
  eyebrow,
  title,
  subtitle,
  heroImage = "/images/hero-1.jpg",
  heroHeading,
  heroDescription,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  heroImage?: string;
  heroHeading: string;
  heroDescription: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#FAF9F6] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Educational Photography Panel */}
      <div className="hidden lg:flex lg:col-span-5 relative bg-[#10264A] text-white flex-col justify-between p-10 overflow-hidden">
        <Image
          src={heroImage}
          alt={heroHeading}
          fill
          priority
          className="object-cover opacity-50"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#10264A]/70 via-[#10264A]/60 to-[#10264A]/95"
        />

        <div className="relative z-10">
          <Link href="/" className="inline-block">
            <VlearninLogo variant="light" showTagline />
          </Link>
        </div>

        <div className="relative z-10 space-y-5 max-w-md">
          <div className="relative aspect-[16/9] w-full rounded-[16px] overflow-hidden border border-white/25 shadow-2xl">
            <Image
              src={heroImage}
              alt={heroHeading}
              fill
              className="object-cover"
            />
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-[#C49A59]/50 text-[#C49A59] text-[11px] font-nav font-bold uppercase tracking-widest">
            {eyebrow}
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold leading-tight text-white">
            {heroHeading}
          </h2>
          <p className="text-sm text-white/80 leading-relaxed">
            {heroDescription}
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-white/70">
          <ShieldCheck className="w-4 h-4 text-[#C49A59]" />
          <span>VLearnin Academy · Bengaluru · Practical Certification Platform</span>
        </div>
      </div>

      {/* Right Authentication Form Panel */}
      <div className="lg:col-span-7 flex flex-col justify-center py-8 px-4 sm:px-8 lg:px-14">
        <div className="max-w-lg w-full mx-auto space-y-5">
          <div className="lg:hidden space-y-3 text-center">
            <Link href="/" className="inline-block">
              <VlearninLogo variant="dark" showTagline />
            </Link>
            <div className="relative aspect-[16/8] w-full rounded-[14px] overflow-hidden border border-[#E1E6EC]">
              <Image src={heroImage} alt={heroHeading} fill className="object-cover" />
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-nav font-bold uppercase tracking-widest text-[#2463A6]">
              {eyebrow}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#10264A]">{title}</h1>
            <p className="text-sm text-[#526477]">{subtitle}</p>
          </div>

          <div className="bg-white border border-[#E1E6EC] rounded-[18px] p-6 sm:p-8 shadow-sm">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
