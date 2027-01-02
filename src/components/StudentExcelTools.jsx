"use client";

import { useRef, useState } from "react";
import { toastSuccess, toastError } from "@/lib/toast";
import { DEFAULT_ACADEMIC_YEAR } from "@/lib/academic-year-default";
import { ButtonSpinner } from "@/components/Loader";

import {
  CLASSES,
  STUDENT_ID_TOO_LONG_MESSAGE,
  apiFetch,
  canonicalStudentId,
  classDisplayLabel,
  classLabel,
  formatStudentId,
  isStudentIdTooLong,
  isValidStudentId,
  normalizeDigits,
  normalizeGender,
  normalizeSection,
  mobileError,
  normalizeMobile,
  statusLabel,
  toBengaliDigits,
} from "@/app/student-info/shared";
import { formatDobBn, toIsoDate } from "@/lib/bengaliDateWords";
import {
  bulkCounts,
  downloadXlsx,
  pick,
  readSpreadsheet,
} from "@/lib/spreadsheet";

const HEADERS = {
  id: ["আইডি", "studentId", "ID", "id"],
  name: ["নাম", "name"],
  class: ["শ্রেণি", "currentClass", "class"],
  section: ["শাখা", "currentSection", "section"],
  roll: ["রোল", "currentRoll", "roll"],
  gender: ["লিঙ্গ", "gender"],
  status: ["বর্তমান অবস্থা", "অবস্থা", "status"],
  year: ["শিক্ষাবর্ষ", "academicYear", "year"],
  fatherName: ["পিতার নাম", "fatherName"],
  fatherMobile: ["পিতার মোবাইল", "fatherMobile"],
  motherName: ["মাতার নাম", "motherName"],
  motherMobile: ["মাতার মোবাইল", "motherMobile"],
  village: ["গ্রাম", "village"],
  remarks: ["মন্তব্য", "remarks"],
  dateOfBirth: ["জন্ম তারিখ", "জন্মতারিখ", "dateOfBirth", "dob"],
};

const statusValue = (raw) => {
  const value = String(raw || "").trim();
  if (["active", "অধ্যয়নরত"].includes(value)) return "active";
  if (["promoted", "শ্রেণি প্রোমোশন", "প্রমোশন"].includes(value)) return "promoted";
  if (["repeat", "repeater", "পুনরাবৃত্তি"].includes(value)) return "repeat";
  if (["completed", "graduated", "পঞ্চম শ্রেণি সমাপ্ত", "উত্তীর্ণ"].includes(value)) return "completed";
  if (["left", "অন্যত্র চলে গেছে", "চলে গেছে", "বিদ্যালয় ত্যাগ"].includes(value)) return "left";
  if (["inactive", "নিষ্ক্রিয়", "নিষ্ক্রিয়"].includes(value)) return "inactive";
  return "active";
};

const toExportRow = (s, includePrivate) => {
  const row = {
    // রপ্তানিতে canonical আইডি (হাইফেন ছাড়া): 20260001
    আইডি: canonicalStudentId(s.studentId),
    নাম: s.name || "",
    শ্রেণি: classDisplayLabel(s.currentClass),
    শাখা: s.currentSection || "",
    রোল: s.currentRoll == null ? "" : toBengaliDigits(s.currentRoll),
    লিঙ্গ: s.gender || "",
    "বর্তমান অবস্থা": statusLabel(s.status || "active"),
    শিক্ষাবর্ষ:
      s.academicYear ?? s.year
        ? toBengaliDigits(s.academicYear ?? s.year)
        : "",
    "পিতার নাম": s.fatherName || "",
  };
  if (includePrivate) row["পিতার মোবাইল"] = toBengaliDigits(s.fatherMobile || "");
  row["মাতার নাম"] = s.motherName || "";
  if (includePrivate) {
    row["মাতার মোবাইল"] = toBengaliDigits(s.motherMobile || "");
    row["গ্রাম"] = s.village || "";
    row["মন্তব্য"] = s.remarks || "";
    row["জন্ম তারিখ"] = formatDobBn(s.dateOfBirth);
  }
  return row;
};

export default function StudentExcelTools({ students, exportStudents, onImported, setNotice }) {
  const fileRef = useRef(null);
  const [preview, setPreview] = useState(null); // [{payload, errors, warnings}]
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const exportAll = async (includePrivate) => {
    setError("");
    try {
      const exportYear = (exportStudents ?? students)[0]?.academicYear;
      await downloadXlsx(
        (exportStudents ?? students).map((s) => toExportRow(s, includePrivate)),
        includePrivate
          ? `শিক্ষার্থীর-তথ্য-${exportYear || ""}-সবসহ.xlsx`
          : `শিক্ষার্থীর-তথ্য-${exportYear || ""}-পাবলিক.xlsx`,
        "শিক্ষার্থী"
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
          toExportRow(
            {
              studentId: "20270001",
              name: "উদাহরণ: মোঃ আরিফ হোসেন",
              currentClass: "প্রথম",
              currentSection: "ক",
              currentRoll: 1,
              gender: "ছেলে",
              status: "active",
              academicYear: DEFAULT_ACADEMIC_YEAR,
              fatherName: "মোঃ আব্দুল করিম",
              fatherMobile: "01712345678",
              motherName: "মোছাঃ রুমা বেগম",
              motherMobile: "01812345678",
              village: "গয়হাট্টা",
              remarks: "",
              dateOfBirth: "2019-06-12",
            },
            true
          ),
        ],
        "শিক্ষার্থী-আমদানি-টেমপ্লেট.xlsx",
        "শিক্ষার্থী"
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
    setBusy(true);
    try {
      const rawRows = await readSpreadsheet(file);
      const byId = new Map(
        students.map((s) => [canonicalStudentId(s.studentId), s])
      );
      const seenInFile = new Map();
      const rows = rawRows
        .filter((r) => Object.values(r).some((v) => String(v).trim() !== ""))
        .map((r) => {
          const errors = [];
          const warnings = [];
          const rawId = pick(r, HEADERS.id);
          const name = pick(r, HEADERS.name);
          const cls = classLabel(pick(r, HEADERS.class));
          if (!rawId || !isValidStudentId(rawId))
            errors.push(
              isStudentIdTooLong(rawId)
                ? STUDENT_ID_TOO_LONG_MESSAGE
                : "সঠিক আইডি নেই (যেমন: ২০২৬০০০১ বা শর্টহ্যান্ড ২৬১)"
            );
          if (!name) errors.push("নাম নেই");
          const fMobileErr = mobileError(pick(r, HEADERS.fatherMobile));
          if (fMobileErr) errors.push(`পিতার মোবাইল: ${fMobileErr}`);
          const mMobileErr = mobileError(pick(r, HEADERS.motherMobile));
          if (mMobileErr) errors.push(`মাতার মোবাইল: ${mMobileErr}`);
          if (!CLASSES.includes(cls)) errors.push("সঠিক শ্রেণি নেই");
          const studentId = canonicalStudentId(rawId);
          const existing = byId.get(studentId);
          if (existing && name && existing.name !== name) {
            warnings.push(
              `এই আইডিটি ${existing.name}-এর জন্য ব্যবহৃত হয়েছে, অন্য আইডি দিন`
            );
          } else if (existing) {
            warnings.push("এই আইডির শিক্ষার্থী ইতিমধ্যে আছে; সারিটি বাদ যেতে পারে");
          }
          if (seenInFile.has(studentId) && isValidStudentId(rawId)) {
            warnings.push("ফাইলের মধ্যেই এই আইডি একাধিকবার আছে");
          }
          seenInFile.set(studentId, true);
          const roll = normalizeDigits(pick(r, HEADERS.roll));
          const year = normalizeDigits(pick(r, HEADERS.year));
          return {
            errors,
            warnings,
            payload: {
              studentId,
              name,
              currentClass: cls,
              currentSection: normalizeSection(pick(r, HEADERS.section)),
              currentRoll: roll === "" ? undefined : Number(roll),
              gender: normalizeGender(pick(r, HEADERS.gender)) || undefined,
              status: statusValue(pick(r, HEADERS.status)),
              academicYear: year === "" ? undefined : Number(year),
              fatherName: pick(r, HEADERS.fatherName) || undefined,
              fatherMobile:
                normalizeMobile(pick(r, HEADERS.fatherMobile)) || undefined,
              motherName: pick(r, HEADERS.motherName) || undefined,
              motherMobile:
                normalizeMobile(pick(r, HEADERS.motherMobile)) || undefined,
              village: pick(r, HEADERS.village) || undefined,
              remarks: pick(r, HEADERS.remarks) || undefined,
              dateOfBirth:
                toIsoDate(pick(r, HEADERS.dateOfBirth)) || undefined,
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
      const { ok, data } = await apiFetch("/bulk", {
        method: "POST",
        body: JSON.stringify(validRows.map((r) => r.payload)),
      });
      if (!ok) {
        setError(data?.message || "আমদানি করা যায়নি।");
        toastError(data?.message || "আমদানি করা যায়নি।");
        return;
      }
      const { inserted, skipped } = bulkCounts(data);
      const importMsg =
        `আমদানি সম্পন্ন: ${toBengaliDigits(inserted ?? validRows.length)} জন যোগ হয়েছে` +
          (data?.updatedCount
            ? `, ${toBengaliDigits(data.updatedCount)} জনের তথ্য হালনাগাদ হয়েছে`
            : "") +
          (skipped != null
            ? `, ${toBengaliDigits(skipped)}টি সারি বাদ গেছে।`
            : "।");
      setNotice(importMsg);
      toastSuccess(importMsg);
      setPreview(null);
      await onImported();
    } catch {
      setError("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  };

  const btnCls =
    "rounded-xl border border-slate-300 px-4 py-2.5 font-bold hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800";

  return (
    <div className="mb-6">
      <div className="flex flex-wrap gap-2">
        <button onClick={() => exportAll(true)} className={btnCls}>
          ডাউনলোড (Excel, সব তথ্যসহ)
        </button>
        <button onClick={() => exportAll(false)} className={btnCls}>
          ডাউনলোড (Excel, মোবাইল ছাড়া)
        </button>
        <button onClick={downloadTemplate} className={btnCls}>
          আমদানির টেমপ্লেট ডাউনলোড
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="rounded-xl bg-blue-700 px-4 py-2.5 font-bold text-white hover:bg-blue-800 disabled:opacity-50"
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
      {error && !preview && (
        <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-200">
          {error}
        </p>
      )}

      {preview && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4">
          <div className="relative my-8 w-full max-w-4xl rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <button
              type="button"
              aria-label="বন্ধ করুন"
              onClick={() => setPreview(null)}
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-xl font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              ✕
            </button>
            <h2 className="mb-2 pr-10 text-lg font-bold">আমদানির পূর্বরূপ</h2>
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
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b bg-slate-50 dark:bg-slate-800">
                    {["আইডি", "নাম", "শ্রেণি/শাখা/রোল", "যাচাই"].map((h) => (
                      <th key={h} className="px-3 py-2 font-bold">
                        {h}
                      </th>
                    ))}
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
                        {classDisplayLabel(row.payload.currentClass)} /{" "}
                        {row.payload.currentSection} /{" "}
                        {row.payload.currentRoll == null
                          ? "—"
                          : toBengaliDigits(row.payload.currentRoll)}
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
