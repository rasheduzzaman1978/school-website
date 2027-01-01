"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FaSearch } from "react-icons/fa";

import Marksheet from "../[resultId]/Marksheet";
import {
  canonicalStudentId,
  formatStudentId,
  isStudentIdTooLong,
  normalizeStudentId,
  STUDENT_ID_TOO_LONG_MESSAGE,
} from "@/lib/studentId";
import { classDisplayLabel } from "@/lib/classes";
import { useCurrentAcademicYear } from "@/lib/useCurrentAcademicYear";

import {
  RESULT_EXAMS as EXAM_OPTIONS,
  isResultPublished,
  resultPublishMessage,
} from "@/lib/result-exams";

const YEARS = [2026, 2027, 2028, 2029, 2030];

const toBn = (value) =>
  String(value ?? "").replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);

export default function ResultsCheck({
  results = [],
  loadError = false,
  publishEntries = {},
  canSeeUnpublished = false,
}) {
  const currentYear = useCurrentAcademicYear();
  const [query, setQuery] = useState("");
  const [selectedExams, setSelectedExams] = useState(
    EXAM_OPTIONS.map((e) => e.value)
  );
  const [selectedYear, setSelectedYear] = useState(null); // null = বর্তমান শিক্ষাবর্ষ
  const effectiveYear = selectedYear ?? String(currentYear);
  const [pickedId, setPickedId] = useState(null);

  const toggleExam = (value) => {
    setSelectedExams((prev) => {
      if (prev.includes(value)) {
        if (prev.length === 1) return prev; // অন্তত একটি পরীক্ষা থাকতেই হবে
        return prev.filter((e) => e !== value);
      }
      return EXAM_OPTIONS.map((e) => e.value).filter(
        (e) => prev.includes(e) || e === value
      );
    });
  };

  // বাছা শিক্ষাবর্ষে নাম/আইডি মিলিয়ে শিক্ষার্থীর তালিকা (একজন একবারই)
  const candidates = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    const searchId = normalizeStudentId(q);
    const byStudent = new Map();
    for (const r of results) {
      if (String(r.academicYear) !== String(effectiveYear)) continue;
      const matches = searchId
        ? canonicalStudentId(r.studentId) === searchId
        : String(r.name || "").includes(q) ||
          String(r.studentId || "").includes(q);
      if (!matches) continue;
      const key = canonicalStudentId(r.studentId);
      const existing = byStudent.get(key);
      // বাছা পরীক্ষার ফলাফলটাই প্রতিনিধি হিসেবে রাখা
      if (!existing || selectedExams.includes(r.examName)) {
        if (!existing || !selectedExams.includes(existing.examName)) {
          byStudent.set(key, r);
        }
      }
    }
    return [...byStudent.values()].sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""), "bn")
    );
  }, [results, query, effectiveYear, selectedExams]);

  // অন্য শিক্ষাবর্ষে এই শিক্ষার্থীর ফলাফল আছে কিনা (বার্তা আলাদা হবে)
  const existsInOtherYear = useMemo(() => {
    const q = query.trim();
    if (!q) return false;
    const searchId = normalizeStudentId(q);
    return results.some((r) => {
      if (String(r.academicYear) === String(effectiveYear)) return false;
      return searchId
        ? canonicalStudentId(r.studentId) === searchId
        : String(r.name || "").includes(q);
    });
  }, [results, query, effectiveYear]);

  const chosen =
    candidates.find((c) => canonicalStudentId(c.studentId) === pickedId) ||
    (candidates.length === 1 ? candidates[0] : null);

  // বাছা শিক্ষার্থীর বাছা পরীক্ষাগুলোর কোনো ফলাফল আছে কিনা
  const hasSelectedResult =
    chosen &&
    results.some(
      (r) =>
        canonicalStudentId(r.studentId) ===
          canonicalStudentId(chosen.studentId) &&
        String(r.academicYear) === String(effectiveYear) &&
        selectedExams.includes(r.examName)
    );

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-600 focus:ring-4 focus:ring-green-600/15 dark:border-slate-600 dark:bg-slate-900 dark:text-white";
  const labelClass =
    "mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200";

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#020817]">
      <section className="bg-gradient-to-br from-green-900 via-green-700 to-emerald-600 text-white print:hidden">
        <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
          <h1 className="text-3xl font-extrabold md:text-4xl">
            🔎 ফলাফল চেক করুন
          </h1>
          <p className="mt-2 max-w-2xl text-green-50">
            নাম বা আইডি লিখুন, কোন কোন পরীক্ষার ফলাফল দেখতে চান বেছে নিন
            (একটি, দুটি বা তিনটিই), আর শিক্ষাবর্ষ বেছে নিন।
          </p>
          <Link
            href="/results"
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/50 bg-white/10 px-4 py-2 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
          >
            ← ফলাফলের তালিকা
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 md:px-6 print:p-0">
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-[#04122d] md:p-6 print:hidden">
          <div className="grid gap-4 lg:grid-cols-3">
            {/* বামে: নাম / আইডি সার্চ */}
            <label className="relative block">
              <span className={labelClass}>নাম / শিক্ষার্থী আইডি</span>
              <FaSearch className="pointer-events-none absolute bottom-3.5 left-4 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPickedId(null);
                }}
                placeholder="নাম বা আইডি লিখুন (যেমন: ২৬১ বা ২০২৬০০০১)"
                aria-label="নাম বা আইডি দিয়ে খুঁজুন"
                className={`${inputClass} pl-11`}
              />
            </label>

            {/* মাঝে: পরীক্ষা বাছাই (একাধিক) */}
            <fieldset>
              <legend className={labelClass}>পরীক্ষার নাম (একাধিক বাছা যাবে)</legend>
              <div className="flex flex-col gap-2">
                {EXAM_OPTIONS.map((exam) => (
                  <label
                    key={exam.value}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${
                      selectedExams.includes(exam.value)
                        ? "border-green-600 bg-green-50 text-green-900 dark:bg-green-900/30 dark:text-green-100"
                        : "border-slate-300 text-slate-600 hover:border-green-400 dark:border-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedExams.includes(exam.value)}
                      onChange={() => toggleExam(exam.value)}
                      className="h-4 w-4 accent-green-700"
                    />
                    {exam.label}
                  </label>
                ))}
              </div>
            </fieldset>

            {/* ডানে: শিক্ষাবর্ষ */}
            <label className="block">
              <span className={labelClass}>শিক্ষাবর্ষ</span>
              <select
                aria-label="শিক্ষাবর্ষ বেছে নিন"
                value={effectiveYear}
                onChange={(e) => {
                  setSelectedYear(e.target.value);
                  setPickedId(null);
                }}
                className={inputClass}
              >
                {YEARS.map((year) => (
                  <option key={year} value={year}>
                    {toBn(year)}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                বাছা পরীক্ষা: {toBn(selectedExams.length)}টি • শিক্ষাবর্ষ{" "}
                {toBn(effectiveYear)}
              </p>
            </label>
          </div>

          {isStudentIdTooLong(query) && (
            <p className="mt-3 text-sm font-semibold text-red-600">
              {STUDENT_ID_TOO_LONG_MESSAGE}
            </p>
          )}
        </div>

        {!canSeeUnpublished &&
          EXAM_OPTIONS.filter(
            (e) =>
              selectedExams.includes(e.value) &&
              !isResultPublished(effectiveYear, e.value, publishEntries)
          ).map((exam) => (
            <p
              key={exam.value}
              className="mt-6 rounded-3xl border border-amber-200 bg-amber-50 px-6 py-5 text-center font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100 print:hidden"
            >
              {exam.label} ({toBn(effectiveYear)}):{" "}
              {resultPublishMessage(effectiveYear, exam.value, publishEntries)}
            </p>
          ))}

        {loadError ? (
          <p className="mt-8 rounded-3xl border border-amber-200 bg-amber-50 px-6 py-10 text-center font-semibold text-slate-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-slate-200 print:hidden">
            ফলাফলের তথ্য এখন আনা যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন।
          </p>
        ) : !query.trim() ? (
          <p className="mt-8 text-center text-slate-500 dark:text-slate-400 print:hidden">
            উপরে শিক্ষার্থীর নাম বা আইডি লিখলেই ফলাফল দেখা যাবে।
          </p>
        ) : candidates.length === 0 ? (
          <p className="mt-8 rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center font-semibold text-slate-600 dark:border-slate-700 dark:bg-[#04122d] dark:text-slate-300 print:hidden">
            {existsInOtherYear
              ? `${toBn(effectiveYear)} শিক্ষাবর্ষে এই শিক্ষার্থীর ফলাফল এখনো প্রকাশিত হয়নি।`
              : `${toBn(effectiveYear)} শিক্ষাবর্ষে এই নাম/আইডির কোনো ফলাফল পাওয়া যায়নি। নাম, আইডি ও শিক্ষাবর্ষ ঠিক আছে কিনা দেখুন।`}
          </p>
        ) : (
          <>
            {candidates.length > 1 && (
              <div className="mt-6 print:hidden">
                <p className="mb-3 font-semibold text-slate-700 dark:text-slate-200">
                  {toBn(candidates.length)} জন শিক্ষার্থী পাওয়া গেছে —
                  যার ফলাফল দেখতে চান তাকে বেছে নিন:
                </p>
                <div className="flex flex-wrap gap-2">
                  {candidates.map((c) => {
                    const key = canonicalStudentId(c.studentId);
                    const active = chosen && canonicalStudentId(chosen.studentId) === key;
                    return (
                      <button
                        key={key}
                        onClick={() => setPickedId(key)}
                        className={`rounded-xl px-4 py-2.5 text-left text-sm font-semibold shadow-sm transition ${
                          active
                            ? "bg-green-700 text-white"
                            : "border border-slate-300 bg-white text-slate-700 hover:border-green-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                        }`}
                      >
                        {c.name}
                        <span className="block text-xs font-medium opacity-80">
                          {classDisplayLabel(c.className)} • শাখা {c.section} •
                          রোল {toBn(c.roll)} • আইডি {formatStudentId(c.studentId)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {chosen && !hasSelectedResult && (
              <p className="mt-8 rounded-3xl border border-amber-200 bg-amber-50 px-6 py-10 text-center font-semibold text-slate-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-slate-200 print:hidden">
                {toBn(effectiveYear)} শিক্ষাবর্ষে {chosen.name}-এর{" "}
                {EXAM_OPTIONS.filter((e) => selectedExams.includes(e.value))
                  .map((e) => e.label)
                  .join(", ")}{" "}
                পরীক্ষার ফলাফল এখনো প্রকাশিত হয়নি।
              </p>
            )}

            {chosen && hasSelectedResult && (
              <Marksheet
                current={chosen}
                allResults={results}
                selectedExams={selectedExams}
                backHref="/results"
                backLabel="← ফলাফলের তালিকা"
              />
            )}
          </>
        )}
      </section>
    </main>
  );
}
