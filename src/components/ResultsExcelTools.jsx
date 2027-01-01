"use client";

import { useRef, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { DEFAULT_ACADEMIC_YEAR } from "@/lib/academic-year-default";
import { toastSuccess, toastError } from "@/lib/toast";
import { ButtonSpinner } from "@/components/Loader";
import {
  bulkCounts,
  downloadXlsx,
  pick,
  readSpreadsheet,
} from "@/lib/spreadsheet";
import {
  STUDENT_ID_TOO_LONG_MESSAGE,
  canonicalStudentId,
  formatStudentId,
  isStudentIdTooLong,
  isValidStudentId,
  normalizeDigits,
  toBengaliDigits,
} from "@/lib/studentId";
import {
  CLASSES,
  classDisplayLabel,
  classLabel,
} from "@/lib/classes";
import { normalizeSection } from "@/lib/sections";

const SUBJECTS = [
  ["bangla", "বাংলা"],
  ["english", "ইংরেজি"],
  ["math", "গণিত"],
  ["environment", "পরিবেশ পরিচিতি"],
  ["science", "বিজ্ঞান"],
  ["bawobi", "বাংলাদেশ ও বিশ্বপরিচয়"],
  ["religion", "ধর্ম"],
  ["others", "অন্যান্য"],
];

const toExportRow = (r) => {
  const row = {
    // রপ্তানিতে canonical আইডি (হাইফেন ছাড়া): 20260001
    আইডি: canonicalStudentId(r.studentId),
    নাম: r.name || "",
    শ্রেণি: classDisplayLabel(r.class),
    শাখা: r.section || "",
    রোল: r.roll == null ? "" : toBengaliDigits(r.roll),
    পরীক্ষা: r.examName || "",
    শিক্ষাবর্ষ:
      r.academicYear == null ? "" : toBengaliDigits(r.academicYear),
  };
  SUBJECTS.forEach(([key, label]) => {
    row[label] =
      r.subjects?.[key] == null ? "" : toBengaliDigits(r.subjects[key]);
  });
  row["মোট"] = r.total == null ? "" : toBengaliDigits(r.total);
  row["অবস্থান"] = r.position == null ? "" : toBengaliDigits(r.position);
  row["উপস্থিতি"] = r.attendance || "";
  return row;
};

// ফলাফলের Excel রপ্তানি/আমদানি — শুধু লগইন করা ব্যবহারকারীদের জন্য
export default function ResultsExcelTools({ results = [] }) {
  const { data: session } = authClient.useSession();
  const fileRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (!session?.user) return null;

  const exportResults = async () => {
    setError("");
    try {
      await downloadXlsx(
        results.map(toExportRow),
        "ফলাফল.xlsx",
        "ফলাফল"
      );
    } catch {
      setError("Excel ফাইল তৈরি করা যায়নি। আবার চেষ্টা করুন।");
    }
  };

  const downloadTemplate = async () => {
    setError("");
    try {
      await downloadXlsx(
        [
          toExportRow({
            studentId: "20270001",
            name: "উদাহরণ: মোঃ আরিফ হোসেন",
            class: "প্রথম",
            section: "ক",
            roll: 1,
            examName: "১ম প্রান্তিক মূল্যায়ন",
            academicYear: DEFAULT_ACADEMIC_YEAR,
            subjects: {
              bangla: 80,
              english: 75,
              math: 90,
              environment: 85,
              religion: 95,
              others: 100,
            },
            attendance: "উপস্থিত",
          }),
        ],
        "ফলাফল-আমদানি-টেমপ্লেট.xlsx",
        "ফলাফল"
      );
    } catch {
      setError("টেমপ্লেট তৈরি করা যায়নি। আবার চেষ্টা করুন।");
    }
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const rawRows = await readSpreadsheet(file);
      const seen = new Set();
      const rows = rawRows
        .filter((r) => Object.values(r).some((v) => String(v).trim() !== ""))
        .map((r) => {
          const errors = [];
          const warnings = [];
          const studentId = canonicalStudentId(
            pick(r, ["আইডি", "studentId", "ID", "id"])
          );
          const name = pick(r, ["নাম", "name"]);
          const cls = classLabel(pick(r, ["শ্রেণি", "class"]));
          const examName = pick(r, ["পরীক্ষা", "examName", "exam"]);
          const year = normalizeDigits(
            pick(r, ["শিক্ষাবর্ষ", "academicYear", "year"])
          );
          if (!isValidStudentId(studentId))
            errors.push(
              isStudentIdTooLong(studentId)
                ? STUDENT_ID_TOO_LONG_MESSAGE
                : "সঠিক আইডি নেই (যেমন: ২০২৬০০০১ বা শর্টহ্যান্ড ২৬১)"
            );
          if (!name) errors.push("নাম নেই");
          if (!cls) errors.push("শ্রেণি নেই");
          else if (!CLASSES.includes(cls))
            errors.push("সঠিক শ্রেণি নেই (প্রাক-প্রাথমিক ৪+/৫+ বা প্রথম–পঞ্চম শ্রেণি)");
          if (!examName) errors.push("পরীক্ষার নাম নেই");
          if (!/^\d{4}$/.test(year)) errors.push("সঠিক শিক্ষাবর্ষ নেই");
          const subjects = {};
          SUBJECTS.forEach(([key, label]) => {
            const raw = normalizeDigits(pick(r, [label, key]));
            if (raw !== "") {
              const mark = Number(raw);
              if (!Number.isFinite(mark) || mark < 0 || mark > 100) {
                errors.push(`${label} বিষয়ের নম্বর ০–১০০-এর মধ্যে হতে হবে`);
              } else {
                subjects[key] = mark;
              }
            }
          });
          if (Object.keys(subjects).length === 0)
            warnings.push("কোনো বিষয়ের নম্বর দেওয়া হয়নি");
          const dupKey = `${studentId}|${year}|${examName}`;
          if (seen.has(dupKey))
            warnings.push("ফাইলের মধ্যেই একই শিক্ষার্থীর একই পরীক্ষার ফলাফল একাধিকবার আছে");
          seen.add(dupKey);
          const roll = normalizeDigits(pick(r, ["রোল", "roll"]));
          if (roll !== "" && !/^\d+$/.test(roll))
            errors.push("রোল শুধু সংখ্যা হতে হবে");
          return {
            errors,
            warnings,
            payload: {
              studentId,
              name,
              class: cls,
              section: normalizeSection(pick(r, ["শাখা", "section"])),
              roll: roll === "" ? undefined : Number(roll),
              examName,
              academicYear: Number(year),
              subjects,
              attendance: pick(r, ["উপস্থিতি", "attendance"]) || "উপস্থিত",
            },
          };
        });
      if (rows.length === 0) {
        setError("ফাইলে কোনো তথ্যের সারি পাওয়া যায়নি।");
        return;
      }
      setPreview(rows);
    } catch {
      setError("ফাইলটি পড়া যায়নি। .xlsx বা .csv ফাইল দিন।");
    } finally {
      setBusy(false);
    }
  };

  const validRows = preview?.filter((r) => r.errors.length === 0) || [];

  const confirmImport = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/results/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validRows.map((r) => r.payload)),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message || "আমদানি করা যায়নি।");
        toastError(data?.message || "আমদানি করা যায়নি।");
        return;
      }
      const { inserted, skipped } = bulkCounts(data);
      const importMsg =
        `আমদানি সম্পন্ন: ${toBengaliDigits(inserted ?? validRows.length)}টি ফলাফল যোগ হয়েছে` +
          (skipped != null
            ? `, ${toBengaliDigits(skipped)}টি সারি বাদ গেছে।`
            : "।") +
          " পেজটি রিফ্রেশ করলে নতুন ফলাফল দেখা যাবে।";
      setMessage(importMsg);
      toastSuccess(importMsg);
      setPreview(null);
    } catch {
      setError("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  };

  const btnCls =
    "rounded-xl border border-white/50 px-4 py-2 text-sm font-bold text-white hover:bg-white/10";

  return (
    <div className="mt-4 border-t border-white/20 pt-4">
      <p className="mb-2 text-sm font-semibold text-blue-50">
        Excel রপ্তানি / আমদানি (অ্যাডমিন)
      </p>
      <div className="flex flex-wrap gap-2">
        <button onClick={exportResults} className={btnCls}>
          ফলাফল Excel রপ্তানি
        </button>
        <button onClick={downloadTemplate} className={btnCls}>
          টেমপ্লেট
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
        >
          {busy ? <ButtonSpinner label="পড়া হচ্ছে…" /> : "Excel/CSV থেকে আমদানি"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={handleFile}
        />
      </div>
      {message && (
        <p className="mt-3 rounded-xl bg-green-500/20 px-4 py-2 text-sm font-semibold text-green-100">
          {message}
        </p>
      )}
      {error && !preview && (
        <p className="mt-3 rounded-xl bg-red-500/20 px-4 py-2 text-sm font-semibold text-red-100">
          {error}
        </p>
      )}

      {preview && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 text-left text-slate-900">
          <div className="relative my-8 w-full max-w-4xl rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-900 dark:text-white">
            <button
              type="button"
              aria-label="বন্ধ করুন"
              onClick={() => setPreview(null)}
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-xl font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              ✕
            </button>
            <h2 className="mb-2 pr-10 text-lg font-bold">ফলাফল আমদানির পূর্বরূপ</h2>
            <p className="mb-4 text-slate-600 dark:text-slate-300">
              মোট {toBengaliDigits(preview.length)}টি সারি; আমদানি হবে{" "}
              {toBengaliDigits(validRows.length)}টি
              {preview.length > validRows.length &&
                `, ত্রুটিপূর্ণ ${toBengaliDigits(
                  preview.length - validRows.length
                )}টি বাদ যাবে`}
              ।
            </p>
            <div className="max-h-[50vh] overflow-auto rounded-2xl border border-slate-200 dark:border-slate-700">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b bg-slate-50 dark:bg-slate-800">
                    {["আইডি", "নাম", "শ্রেণি/শাখা/রোল", "পরীক্ষা", "মোট", "যাচাই"].map(
                      (h) => (
                        <th key={h} className="px-3 py-2 font-bold">
                          {h}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {preview.map((row, i) => (
                    <tr
                      key={i}
                      className={`border-b last:border-0 dark:border-slate-800 ${
                        row.errors.length
                          ? "bg-red-50 dark:bg-red-900/20"
                          : row.warnings.length
                            ? "bg-amber-50 dark:bg-amber-900/20"
                            : ""
                      }`}
                    >
                      <td className="px-3 py-2">
                        {formatStudentId(row.payload.studentId)}
                      </td>
                      <td className="px-3 py-2">{row.payload.name || "—"}</td>
                      <td className="px-3 py-2">
                        {classDisplayLabel(row.payload.class)} /{" "}
                        {row.payload.section} /{" "}
                        {row.payload.roll == null
                          ? "—"
                          : toBengaliDigits(row.payload.roll)}
                      </td>
                      <td className="px-3 py-2">
                        {row.payload.examName} (
                        {toBengaliDigits(row.payload.academicYear)})
                      </td>
                      <td className="px-3 py-2">
                        {toBengaliDigits(
                          Object.values(row.payload.subjects).reduce(
                            (a, b) => a + b,
                            0
                          )
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {row.errors.length ? (
                          <span className="font-semibold text-red-700">
                            {row.errors.join("؛ ")}
                          </span>
                        ) : row.warnings.length ? (
                          <span className="font-semibold text-amber-700">
                            {row.warnings.join("؛ ")}
                          </span>
                        ) : (
                          <span className="text-green-700">ঠিক আছে</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {error && (
              <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-200">
                {error}
              </p>
            )}
            <div className="mt-5 flex gap-2">
              <button
                onClick={confirmImport}
                disabled={busy || validRows.length === 0}
                className="rounded-xl bg-green-700 px-6 py-2.5 font-bold text-white hover:bg-green-800 disabled:opacity-50"
              >
                {busy
                  ? "আমদানি হচ্ছে…"
                  : `নিশ্চিত করুন (${toBengaliDigits(validRows.length)}টি)`}
              </button>
              <button
                onClick={() => setPreview(null)}
                className="rounded-xl border border-slate-300 px-6 py-2.5 font-bold dark:border-slate-600"
              >
                বাতিল
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
