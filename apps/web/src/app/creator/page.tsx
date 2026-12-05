"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { creatorFetch } from "@/lib/creator-auth";

export default function CreatorIndexPage() {
  const router = useRouter();

  useEffect(() => {
    creatorFetch("/creator/me")
      .then((res) => {
        window.location.replace(res?.creator ? "/creator/dashboard/" : "/creator/login/");
      })
      .catch(() => {
        window.location.replace("/creator/login/");
      });
  }, [router]);

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
      <div className="bg-white border border-[#E1E6EC] rounded-[15px] px-8 py-6 text-center shadow-sm">
        <p className="font-nav text-sm font-semibold text-[#2463A6]">
          Redirecting to VLearnin Creator Studio...
        </p>
      </div>
    </div>
  );
}
