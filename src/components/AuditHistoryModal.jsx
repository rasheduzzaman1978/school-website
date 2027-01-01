"use client";
import { useEffect, useState } from "react";
import { formatAuditDateTime, ROLE_BN } from "@/lib/audit";

const ACTION_BN = { create: "যোগ করেছেন", update: "হালনাগাদ করেছেন", delete: "মুছে ফেলেছেন", "bulk-import": "Excel আমদানি করেছেন", "bulk-delete": "একসঙ্গে মুছে ফেলেছেন" };
const TYPE_BN = { "student-info": "শিক্ষার্থীর তথ্য", result: "ফলাফল" };

export default function AuditHistoryModal({ onClose }) {
  const [logs, setLogs] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/audit-log?limit=200", { cache: "no-store" })
      .then(async (r) => { const d = await r.json().catch(() => null); if (!r.ok) throw new Error(d?.message || "ইতিহাস আনা যায়নি"); setLogs(d.logs || []); })
      .catch((e) => setError(e.message));
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4">
      <div className="relative my-8 w-full max-w-2xl rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-900">
        <button type="button" aria-label="বন্ধ করুন" onClick={onClose} className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-xl font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
        <h2 className="mb-4 pr-10 text-lg font-bold">হালনাগাদের ইতিহাস</h2>
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
        {!logs && !error && <p className="text-slate-500">লোড হচ্ছে…</p>}
        {logs && logs.length === 0 && <p className="text-slate-500">এখনো কোনো হালনাগাদের ইতিহাস নেই। এখন থেকে শিক্ষার্থীর তথ্য ও ফলাফলের প্রতিটি হালনাগাদে কে করেছেন, তারিখ ও সময়সহ এখানে থাকবে।</p>}
        {logs && logs.length > 0 && (
          <ul className="max-h-[65vh] space-y-2 overflow-y-auto pr-1">
            {logs.map((log) => (
              <li key={log._id} className="rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-700">
                <p className="font-semibold">{log.actor?.name}{ROLE_BN[log.actor?.role] ? ` (${ROLE_BN[log.actor.role]})` : ""} — {TYPE_BN[log.type] || log.type} {ACTION_BN[log.action] || log.action}</p>
                <p className="text-sm text-slate-600 dark:text-slate-300">{[log.name, log.studentId ? `আইডি: ${String(log.studentId).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d])}` : "", log.detail].filter(Boolean).join(" · ")}</p>
                <p className="text-sm text-slate-500">{formatAuditDateTime(log.at)}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
