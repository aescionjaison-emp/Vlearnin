"use client";

import React, { useEffect, useState } from "react";
import { Download, FileSpreadsheet, FileJson, Upload } from "lucide-react";
import { AdminShell, AdminStatusBadge } from "@/components/admin/AdminShell";
import { adminFetch } from "@/lib/admin-auth";

export default function AdminBackupPage() {
  const [backups, setBackups] = useState<any[]>([]);
  const [imports, setImports] = useState<any[]>([]);
  const [xlsxTables, setXlsxTables] = useState<string[]>([
    "students",
    "courses",
    "batches",
    "enrollments",
    "mentors",
    "certificates",
  ]);
  const [xlsxBase64, setXlsxBase64] = useState("");
  const [xlsxName, setXlsxName] = useState("");
  const [xlsxPreview, setXlsxPreview] = useState<any>(null);
  const [xlsxStrategy, setXlsxStrategy] = useState<"SKIP_DUPLICATES" | "UPDATE_EXISTING">(
    "SKIP_DUPLICATES",
  );
  const [jsonPayload, setJsonPayload] = useState<any>(null);
  const [jsonPreview, setJsonPreview] = useState<any>(null);
  const [feedback, setFeedback] = useState("");

  const load = async () => {
    try {
      const res = await adminFetch<{ backups: any[]; imports: any[] }>("/admin/backup/history");
      setBackups(res.backups || []);
      setImports(res.imports || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleExportXlsx = async () => {
    try {
      const res = (await adminFetch("/admin/backup/export-xlsx", {
        method: "POST",
        body: JSON.stringify({ tables: xlsxTables }),
      })) as unknown as Response;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `VLearnin-Export-${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback("Multi-sheet Excel workbook exported.");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Excel export failed");
    }
  };

  const handleExportJson = async () => {
    try {
      const res = (await adminFetch("/admin/backup/export-json", {
        method: "POST",
      })) as unknown as Response;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `VLearnin-Backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback("Full JSON backup exported.");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "JSON backup export failed");
    }
  };

  const onSelectXlsx = async (file: File | null) => {
    if (!file) return;
    setXlsxName(file.name);
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const b64 = btoa(binary);
    setXlsxBase64(b64);
    try {
      const res = await adminFetch("/admin/backup/import-xlsx/preview", {
        method: "POST",
        body: JSON.stringify({ base64: b64 }),
      });
      setXlsxPreview(res.summary);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not preview workbook");
    }
  };

  const applyXlsxImport = async () => {
    if (!xlsxBase64) return;
    try {
      const res = await adminFetch<{ job: any }>("/admin/backup/import-xlsx/apply", {
        method: "POST",
        body: JSON.stringify({
          base64: xlsxBase64,
          fileName: xlsxName,
          strategy: xlsxStrategy,
        }),
      });
      setFeedback(
        `Import complete: ${res.job.insertedRows} inserted, ${res.job.updatedRows} updated, ${res.job.skippedRows} skipped.`,
      );
      setXlsxPreview(null);
      setXlsxBase64("");
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Import failed");
    }
  };

  const onSelectJson = async (file: File | null) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      setJsonPayload(parsed);
      const res = await adminFetch("/admin/backup/restore-json/preview", {
        method: "POST",
        body: JSON.stringify({ payload: parsed }),
      });
      setJsonPreview(res);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Invalid JSON backup file");
    }
  };

  const applyJsonRestore = async () => {
    if (!jsonPayload) return;
    try {
      const res = await adminFetch<{ message: string }>("/admin/backup/restore-json/apply", {
        method: "POST",
        body: JSON.stringify({ payload: jsonPayload }),
      });
      setFeedback(res.message);
      setJsonPreview(null);
      setJsonPayload(null);
      await load();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Restore failed");
    }
  };

  return (
    <AdminShell
      title="Backup, Excel Export/Import & Restore"
      subtitle="Export multi-sheet XLSX workbooks, import records safely with conflict checks, and manage JSON backups."
    >
      {() => (
        <div className="space-y-6">
          {feedback && (
            <div className="p-3.5 rounded-[12px] bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D] flex items-center justify-between">
              <span>{feedback}</span>
              <button type="button" onClick={() => setFeedback("")} className="underline cursor-pointer">
                Dismiss
              </button>
            </div>
          )}

          {/* Export Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-[#15803D]" />
                <h2 className="text-base font-bold text-[#10264A]">Excel (.xlsx) Export</h2>
              </div>
              <p className="text-xs text-[#526477]">
                Select sheets to include in the formula-safe multi-sheet Excel workbook:
              </p>
              <div className="flex flex-wrap gap-2">
                {["students", "courses", "batches", "enrollments", "mentors", "certificates"].map(
                  (t) => {
                    const checked = xlsxTables.includes(t);
                    return (
                      <label
                        key={t}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                          checked
                            ? "bg-[#F1F6FB] border-[#2463A6] text-[#2463A6]"
                            : "bg-white border-[#E1E6EC] text-[#526477]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() =>
                            setXlsxTables((prev) =>
                              checked ? prev.filter((x) => x !== t) : [...prev, t],
                            )
                          }
                        />
                        {t}
                      </label>
                    );
                  },
                )}
              </div>
              <button
                type="button"
                onClick={handleExportXlsx}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-[#17324D] text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#C49A59]" />
                <span>Download .xlsx Workbook</span>
              </button>
            </div>

            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <FileJson className="w-5 h-5 text-[#2463A6]" />
                <h2 className="text-base font-bold text-[#10264A]">Full JSON Snapshot Backup</h2>
              </div>
              <p className="text-xs text-[#526477]">
                Download a complete versioned JSON backup (schema v2.0) with SHA-256 integrity checksum. Password hashes and secret tokens are excluded.
              </p>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-[#2463A6] text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Full JSON Backup</span>
              </button>
            </div>
          </div>

          {/* Import & Restore Wizards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-4">
              <h3 className="text-sm font-bold text-[#10264A] flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#2463A6]" />
                <span>Excel (.xlsx) Import Wizard</span>
              </h3>
              <input
                type="file"
                accept=".xlsx"
                onChange={(e) => onSelectXlsx(e.target.files?.[0] || null)}
                className="block w-full text-xs text-[#526477]"
              />
              {xlsxPreview && (
                <div className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] space-y-3 text-xs">
                  <p className="font-bold text-[#10264A]">Validation Preview</p>
                  {Object.entries(xlsxPreview).map(([sheet, stats]: [string, any]) => (
                    <p key={sheet} className="text-[#526477]">
                      <strong className="text-[#10264A]">{sheet}:</strong> {stats.valid} valid /{" "}
                      {stats.total} rows ({stats.invalid} invalid)
                    </p>
                  ))}
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">Conflict Strategy:</span>
                    <select
                      value={xlsxStrategy}
                      onChange={(e) => setXlsxStrategy(e.target.value as any)}
                      className="px-2.5 py-1.5 rounded-lg border border-[#D8E2EE] bg-white"
                    >
                      <option value="SKIP_DUPLICATES">Skip Duplicates</option>
                      <option value="UPDATE_EXISTING">Update Existing</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={applyXlsxImport}
                    className="px-4 py-2 rounded-[10px] bg-[#15803D] text-white font-semibold cursor-pointer"
                  >
                    Create Safety Snapshot &amp; Apply Import
                  </button>
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E1E6EC] rounded-[16px] p-6 space-y-4">
              <h3 className="text-sm font-bold text-[#10264A] flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#C49A59]" />
                <span>Safe JSON Restore</span>
              </h3>
              <input
                type="file"
                accept=".json"
                onChange={(e) => onSelectJson(e.target.files?.[0] || null)}
                className="block w-full text-xs text-[#526477]"
              />
              {jsonPreview && (
                <div className="p-4 rounded-[12px] bg-[#FAF9F6] border border-[#E1E6EC] space-y-3 text-xs">
                  <p className="font-bold text-[#10264A]">
                    Verified Backup ({new Date(jsonPreview.exportedAt).toLocaleString("en-IN")})
                  </p>
                  <p className="text-[#526477]">
                    Pre-restore safety snapshot will be created automatically before restoring.
                  </p>
                  <button
                    type="button"
                    onClick={applyJsonRestore}
                    className="px-4 py-2 rounded-[10px] bg-[#17324D] text-white font-semibold cursor-pointer"
                  >
                    Restore Backup Safely
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* History Tables */}
          <div className="bg-white border border-[#E1E6EC] rounded-[16px] overflow-x-auto">
            <div className="px-6 py-4 border-b border-[#E1E6EC]">
              <h3 className="text-sm font-bold text-[#10264A]">Backup &amp; Safety Snapshot History</h3>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] border-b border-[#E1E6EC] text-[#526477] uppercase">
                <tr>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">File Name</th>
                  <th className="px-5 py-3">Checksum</th>
                  <th className="px-5 py-3">Created By</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E6EC]">
                {backups.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-6 text-center text-[#526477]">
                      No backups recorded yet.
                    </td>
                  </tr>
                ) : (
                  backups.map((b) => (
                    <tr key={b.id}>
                      <td className="px-5 py-3">
                        <AdminStatusBadge status={b.status} />{" "}
                        <span className="ml-1 font-semibold">{b.backupType}</span>
                      </td>
                      <td className="px-5 py-3 font-mono">{b.fileName}</td>
                      <td className="px-5 py-3 font-mono text-[#526477]">
                        {String(b.checksum).slice(0, 12)}...
                      </td>
                      <td className="px-5 py-3">{b.createdByName || "Admin"}</td>
                      <td className="px-5 py-3">
                        {new Date(b.createdAt).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
