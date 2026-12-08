"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Link from "@/components/SafeLink";
import { SmartVideo } from "./SmartVideo";
import { useSiteContent } from "./SiteContentProvider";
import type { VisualBlock } from "@/lib/site-content";

function normalizeRoute(p: string | null): string {
  if (!p || p === "/") return "/";
  return p.endsWith("/") ? p : `${p}/`;
}

export function CustomBlocksZone() {
  const pathname = usePathname();
  const { content } = useSiteContent();
  const routeKey = normalizeRoute(pathname);
  const blocks: VisualBlock[] = content.customBlocks?.[routeKey] || [];

  if (blocks.length === 0) return null;

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-16 py-8 space-y-6">
      {blocks.map((blk) => {
        const st = (blk.style || {}) as React.CSSProperties;
        const hiddenCls = (blk.hiddenOn || [])
          .map((d) =>
            d === "mobile"
              ? "hidden sm:block"
              : d === "tablet"
                ? "sm:hidden lg:block"
                : d === "desktop"
                  ? "lg:hidden"
                  : "",
          )
          .join(" ");

        return (
          <div
            key={blk.id}
            data-block-id={blk.id}
            data-editable-path={`customBlocks.${routeKey}.${blk.id}`}
            style={st}
            className={`${hiddenCls} transition-all`}
          >
            {blk.type === "heading" && (
              <h2 style={st}>{blk.content.text || "Heading"}</h2>
            )}
            {blk.type === "text" && (
              <p style={st}>{blk.content.text || ""}</p>
            )}
            {blk.type === "button" && (
              <Link
                href={blk.content.href || "/courses/"}
                style={st}
                className="inline-flex items-center justify-center"
              >
                {blk.content.label || "Click Here"}
              </Link>
            )}
            {blk.type === "image" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={blk.content.src || "/images/hero-1.jpg"}
                alt={blk.content.alt || "Visual Asset"}
                style={st}
              />
            )}
            {blk.type === "video" && (
              <SmartVideo src={blk.content.src} className="w-full rounded-[16px] bg-black" />
            )}
            {blk.type === "hero" && (
              <div className="space-y-4">
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#C49A59]">
                  {blk.content.badge || "VLEARNIN"}
                </span>
                <h2 className="text-3xl font-bold">{blk.content.heading}</h2>
                <p className="text-sm opacity-85 max-w-2xl">{blk.content.description}</p>
                {blk.content.ctaLabel && (
                  <Link
                    href={blk.content.ctaHref || "/courses/"}
                    className="inline-flex px-5 py-2.5 rounded-[10px] bg-[#C49A59] text-[#10264A] text-xs font-bold"
                  >
                    {blk.content.ctaLabel}
                  </Link>
                )}
              </div>
            )}
            {blk.type === "discount-banner" && (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-base">{blk.content.title}</p>
                  <p className="text-xs font-mono">Code: {blk.content.code}</p>
                </div>
                <Link
                  href={blk.content.ctaHref || "/courses/"}
                  className="px-4 py-2 rounded-[10px] bg-[#10264A] text-white text-xs font-bold"
                >
                  {blk.content.ctaLabel || "Apply Offer"}
                </Link>
              </div>
            )}
            {blk.type === "feature-card" && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                {blk.content.image && (
                  <div className="md:col-span-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={blk.content.image}
                      alt={blk.content.title || "Feature"}
                      className="w-full h-44 object-cover rounded-[12px]"
                    />
                  </div>
                )}
                <div className="md:col-span-8 space-y-2">
                  <h3 className="text-lg font-bold">{blk.content.title}</h3>
                  <p className="text-sm opacity-80">{blk.content.description}</p>
                  {blk.content.ctaLabel && (
                    <Link
                      href={blk.content.ctaHref || "/courses/"}
                      className="inline-flex px-4 py-2 rounded-lg bg-[#17324D] text-white text-xs font-semibold"
                    >
                      {blk.content.ctaLabel}
                    </Link>
                  )}
                </div>
              </div>
            )}
            {blk.type === "testimonial" && (
              <blockquote className="space-y-2">
                <p className="text-base italic">&ldquo;{blk.content.quote}&rdquo;</p>
                <footer className="text-xs font-bold">
                  {blk.content.author} · <span className="font-normal opacity-75">{blk.content.role}</span>
                </footer>
              </blockquote>
            )}
            {blk.type === "stats" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
                {(blk.content.items || []).map((it: any, idx: number) => (
                  <div key={idx}>
                    <p className="text-3xl font-extrabold">{it.value}</p>
                    <p className="text-xs opacity-75 mt-1">{it.label}</p>
                  </div>
                ))}
              </div>
            )}
            {blk.type === "faq" && (
              <div className="space-y-1.5">
                <h4 className="font-bold text-sm">{blk.content.question}</h4>
                <p className="text-xs opacity-80">{blk.content.answer}</p>
              </div>
            )}
            {blk.type === "divider" && <hr className="border-t border-[#E1E6EC]" />}
            {blk.type === "spacer" && <div style={{ height: blk.content.height || "48px" }} />}
          </div>
        );
      })}
    </section>
  );
}
