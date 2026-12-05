"use client";

import React, { useEffect, useState } from "react";
import { resolveMediaUrl } from "@/lib/media-idb";

export function SmartVideo({
  src,
  className = "w-full rounded-lg border border-[#E1E6EC] bg-black",
}: {
  src?: string | null;
  className?: string;
}) {
  const [resolved, setResolved] = useState<string>("");
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    let revokeUrl = "";
    setMissing(false);

    if (!src) {
      setResolved("");
      return;
    }

    resolveMediaUrl(src).then(({ url, revoke }) => {
      if (!active) {
        if (revoke && url) URL.revokeObjectURL(url);
        return;
      }
      if (!url) {
        setMissing(true);
        setResolved("");
      } else {
        if (revoke) revokeUrl = url;
        setResolved(url);
      }
    });

    return () => {
      active = false;
      if (revokeUrl) URL.revokeObjectURL(revokeUrl);
    };
  }, [src]);

  if (!src || missing) {
    return (
      <div className="p-3 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[11px] text-[#B45309]">
        Video file not available in this browser session. Re-upload or paste a video URL.
      </div>
    );
  }

  if (!resolved) {
    return (
      <div className="p-3 rounded-lg bg-[#F7F8FA] border border-[#E1E6EC] text-[11px] text-[#526477]">
        Loading video preview...
      </div>
    );
  }

  return (
    <video
      key={resolved}
      controls
      playsInline
      preload="metadata"
      className={className}
      src={resolved}
    />
  );
}
