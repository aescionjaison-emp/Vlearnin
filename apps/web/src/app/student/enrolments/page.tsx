"use client";

import React, { useEffect, useState } from "react";
import Link from "@/components/SafeLink";
import { StudentShell, StudentStatusBadge } from "@/components/student/StudentShell";
import { studentFetch } from "@/lib/student-auth";

export default function StudentEnrolmentsPage() {
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentFetch<{ enrollments: any[] }>("/student/courses")
      .then((res) => setEnrollments(res.enrollments || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <StudentShell title="My Enrolments" subtitle="Inspect enrolled courses, enrollment dates, original fees, applied discounts, and payment status.">
      {() => (
        <div className="space-y-5">
          {loading ? (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-8 text-xs text-[#526477]">Loading enrolment history...</div>
          ) : enrollments.length === 0 ? (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-10 text-center space-y-3">
              <p className="text-sm font-bold text-[#10264A]">No Enrolments Found</p>
              <Link href="/courses" className="inline-flex px-4 py-2 rounded-lg bg-[#17324D] text-white text-xs font-semibold">
                Browse Courses
              </Link>
            </div>
          ) : (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9F6] border-b border-[#E1E6EC] text-[#526477] uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Course</th>
                    <th className="px-4 py-3">Enrolled Date</th>
                    <th className="px-4 py-3">Original Fee</th>
                    <th className="px-4 py-3">Discount</th>
                    <th className="px-4 py-3">Final Fee</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E6EC]">
                  {enrollments.map((e) => (
                    <tr key={e.id} className="hover:bg-[#FAF9F6]">
                      <td className="px-4 py-3 font-bold text-[#10264A]">{e.course?.title}</td>
                      <td className="px-4 py-3 text-[#526477]">{new Date(e.enrolledAt || e.registeredAt).toLocaleDateString("en-IN")}</td>
                      <td className="px-4 py-3">₹{Number(e.originalFee ?? 5000).toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3 text-[#15803D]">
                        -₹{Number(e.discountAmount ?? 0).toLocaleString("en-IN")}
                        {e.discountCode ? ` (${e.discountCode})` : ""}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#10264A]">₹{Number(e.finalFee ?? 5000).toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3"><StudentStatusBadge status={e.paymentStatus || "VERIFIED"} /></td>
                      <td className="px-4 py-3"><StudentStatusBadge status={e.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </StudentShell>
  );
}
