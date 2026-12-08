"use client";

import React, { useEffect, useState } from "react";
import Link from "@/components/SafeLink";
import { Award, Download, ExternalLink, ShieldCheck } from "lucide-react";
import { StudentShell, StudentStatusBadge } from "@/components/student/StudentShell";
import { getApiUrl } from "@/lib/api";
import { shouldUseDemoMode } from "@/lib/demo-store";
import { studentFetch } from "@/lib/student-auth";

export default function StudentCertificatesPage() {
  const [certificates, setCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentFetch<{ certificates: any[] }>("/student/certificates")
      .then((res) => setCertificates(res.certificates || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadDemoCertificate = (cert: any) => {
    const win = window.open("", "_blank", "width=900,height=650");
    if (!win) return;
    const issued = new Date(cert.issueDate).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    win.document.write(`<!doctype html>
<html>
<head>
<title>${cert.certificateId} - VLearnin Certificate</title>
<style>
  body { font-family: Georgia, serif; background: #FAF9F6; margin: 0; padding: 32px; color: #10264A; }
  .frame { max-width: 780px; margin: 0 auto; background: #fff; border: 8px solid #10264A; padding: 48px; box-shadow: 0 12px 32px rgba(16,38,74,0.12); }
  .inner { border: 2px solid #C49A59; padding: 36px; text-align: center; }
  .eyebrow { font-family: sans-serif; font-size: 12px; letter-spacing: 3px; text-transform: uppercase; color: #2463A6; font-weight: 700; }
  h1 { font-size: 32px; margin: 12px 0 8px; }
  .name { font-size: 28px; color: #10264A; border-bottom: 2px solid #C49A59; display: inline-block; padding: 6px 24px; margin: 16px 0; }
  .prog { font-size: 20px; font-weight: 700; color: #2463A6; margin: 10px 0; }
  .meta { font-family: sans-serif; font-size: 12px; color: #526477; margin-top: 28px; display: flex; justify-content: space-between; }
  @media print { body { background: #fff; padding: 0; } .no-print { display: none; } }
</style>
</head>
<body>
  <div class="frame">
    <div class="inner">
      <div class="eyebrow">VLearnin Academy Â· Official Certification</div>
      <h1>Certificate of Completion</h1>
      <p>This is to certify that</p>
      <div class="name">${cert.recipientName}</div>
      <p>has successfully completed all lessons and passed the readiness assessment for</p>
      <div class="prog">${cert.programmeTitle}</div>
      <p>${cert.programmeDuration} Â· Grade: ${cert.grade || "Merit"}</p>
      <div class="meta">
        <span>Certificate ID: <strong>${cert.certificateId}</strong></span>
        <span>Issued: <strong>${issued}</strong></span>
        <span>${cert.issuingAuthority}</span>
      </div>
    </div>
  </div>
  <div class="no-print" style="text-align:center;margin-top:20px;">
    <button onclick="window.print()" style="padding:10px 20px;background:#10264A;color:#fff;border:none;border-radius:8px;cursor:pointer;font-weight:bold;">Print / Save as PDF</button>
  </div>
</body>
</html>`);
    win.document.close();
  };

  return (
    <StudentShell
      title="My Certificates"
      subtitle="Download official VLearnin PDF credentials and share QR verification links with employers."
    >
      {() => (
        <div className="space-y-6">
          {loading ? (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-8 text-sm text-[#526477]">
              Loading certificates...
            </div>
          ) : certificates.length === 0 ? (
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-10 text-center space-y-3">
              <Award className="w-10 h-10 text-[#C49A59] mx-auto" />
              <h2 className="text-lg font-bold text-[#10264A]">No Certificates Issued Yet</h2>
              <p className="text-sm text-[#526477] max-w-md mx-auto">
                Upon completing your certification programme and capstone evaluation, your verified VLearnin certificate will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 flex flex-col justify-between gap-5 shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#2463A6] bg-[#F1F6FB] px-2.5 py-1 rounded-md border border-[#D8E2EE]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {cert.certificateId}
                      </span>
                      <StudentStatusBadge status={cert.status} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#10264A]">{cert.programmeTitle}</h3>
                      <p className="text-xs text-[#526477] mt-1">
                        {cert.programmeDuration} Ã‚Â· Grade: {cert.grade || "Merit"}
                      </p>
                    </div>
                    <div className="text-xs text-[#526477] space-y-1 pt-2 border-t border-[#E1E6EC]">
                      <p>
                        <strong className="text-[#10264A]">Recipient:</strong> {cert.recipientName}
                      </p>
                      <p>
                        <strong className="text-[#10264A]">Issued:</strong>{" "}
                        {new Date(cert.issueDate).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                      <p>
                        <strong className="text-[#10264A]">Authority:</strong> {cert.issuingAuthority}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    {shouldUseDemoMode() ? (
                      <button
                        type="button"
                        onClick={() => handleDownloadDemoCertificate(cert)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#17324D] hover:bg-[#10264A] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#C49A59]" />
                        <span>View / Save PDF</span>
                      </button>
                    ) : (
                      <a
                        href={getApiUrl(`/student/certificates/${cert.certificateId}/pdf`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#17324D] hover:bg-[#10264A] text-white text-xs font-semibold"
                      >
                        <Download className="w-3.5 h-3.5 text-[#C49A59]" />
                        <span>Download PDF</span>
                      </a>
                    )}
                    <Link
                      href={`/verify-certificate/sample/`}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] border border-[#D8E2EE] text-[#10264A] hover:bg-[#FAF9F6] text-xs font-semibold"
                    >
                      <span>Public Verify Page</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </StudentShell>
  );
}
