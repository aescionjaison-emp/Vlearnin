"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getStudentMe } from "@/lib/student-auth";

export default function StudentIndexPage() {
  const router = useRouter();

  useEffect(() => {
    getStudentMe().then((me) => {
      window.location.replace(me?.student ? "/student/dashboard/" : "/student/login/");
    });
  }, [router]);

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
      <div className="bg-white border border-[#E1E6EC] rounded-[15px] px-8 py-6 text-center shadow-sm">
        <p className="font-nav text-sm font-semibold text-[#2463A6]">
          Redirecting to VLearnin Student Portal...
        </p>
      </div>
    </div>
  );
}
