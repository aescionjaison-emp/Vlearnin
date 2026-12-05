"use client";

import React, { useEffect } from "react";

export default function GlobalAppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("VLearnin Client Error:", error);
  }, [error]);

  const handleResetCache = () => {
    try {
      window.localStorage.removeItem("vlearnin_demo_platform_v1");
      window.localStorage.removeItem("vlearnin_demo_admin_session");
      window.localStorage.removeItem("vlearnin_demo_student_session");
      window.localStorage.removeItem("vlearnin_demo_creator_session");
    } catch {
      // ignore
    }
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6 text-[#10264A]">
      <div className="max-w-md w-full bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-4 shadow-sm text-center">
        <h2 className="text-lg font-bold text-[#10264A]">Page Recovery</h2>
        <p className="text-xs text-[#526477]">
          {error?.message || "A cached page version conflicted with the latest update."}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 rounded-[10px] border border-[#D8E2EE] text-xs font-semibold cursor-pointer"
          >
            Try Again
          </button>
          <button
            type="button"
            onClick={handleResetCache}
            className="px-4 py-2 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
          >
            Reset Session &amp; Reload
          </button>
        </div>
      </div>
    </div>
  );
}
