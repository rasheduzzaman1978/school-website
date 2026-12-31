"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { PageLoader, ButtonSpinner } from "@/components/Loader";
import { toastSuccess, toastError } from "@/lib/toast";
import { sanitizeDigits } from "@/lib/marks";
import {
  CLASS_OPTIONS,
  CLASSES,
  SECTIONS,
  STATUSES,
  apiFetch,
  classDisplayLabel,
  classIndex,
  classLabel,
  extractStudents,
  formatStudentId,
  normalizeDigits,
  sortStudents,
  toBengaliDigits,
} from "../shared";

const inputCls =
  "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-slate-900 outline-none focus:border-green-600 dark:border-slate-600 dark:bg-slate-800 dark:text-white";

// ডিফল্ট প্রস্তাবনা: পরের শ্রেণি (পঞ্চম → উত্তীর্ণ), একই শাখা,
// নতুন শ্রেণি+শাখায় আগের রোলের ক্রমে নতুন রোল ১,২,৩…
function buildRows(students) {
  const active = sortStudents(
    students.filter((s) => (s.status || "active") === "active")
  );
  const counters = {};
  return active.map((student) => {
    const idx = classIndex(student.currentClass);
    if (idx >= CLASSES.length - 1) {
      return {
        student,
        newClass: classLabel(student.currentClass) || "পঞ্চম",
        newSection: student.currentSection || "ক",
        newRoll: "",
        status: "graduated",
      };
    }
    const newClass = CLASSES[Math.max(idx, 0) + 1] || "প্রথম";
    const newSection = SECTIONS.includes(student.currentSection)
      ? student.currentSection
      : "ক";
    const key = `${newClass}|${newSection}`;
    counters[key] = (counters[key] || 0) + 1;
    return {
      student,
      newClass,
      newSection,
      newRoll: toBengaliDigits(counters[key]),
      status: "active",
    };
  });
}

export default function PromotionPage() {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [fromYear, setFromYear] = useState(
    toBengaliDigits(new Date().getFullYear())
  );
  const [toYear, setToYear] = useState(
    toBengaliDigits(new Date().getFullYear() + 1)
  );
  const [showSummary, setShowSummary] = useState(false);
  const [showUndo, setShowUndo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const { ok, status, data } = await apiFetch("");
      if (status === 401) {
        setLoadError("unauthorized");
        return;
      }
      if (!ok) {
        setLoadError(
          data?.message ||
            "তথ্য লোড করা যায়নি। সার্ভার ঘুমিয়ে থাকলে একটু পরে আবার চেষ্টা করুন।"
        );
        return;
      }
      const students = extractStudents(data);
      let nextRows = buildRows(students);

      // সার্ভারের প্রস্তাবনা (preview) পাওয়া গেলে সেটি বসানো হবে;
      // না পাওয়া গেলে উপরের ডিফল্ট প্রস্তাবনাই থাকবে।
      try {
        const preview = await apiFetch(
          `/promote/preview?toYear=${new Date().getFullYear() + 1}`
        );
        if (preview.ok) {
          const proposals = extractStudents(preview.data);
          const byId = new Map(
            proposals.map((p) => [p.studentId, p])
          );
          if (byId.size > 0) {
            nextRows = nextRows.map((row) => {
              const p = byId.get(row.student.studentId);
              // প্রাক-প্রাথমিক শ্রেণি সার্ভার চেনে না (warning দেয়);
              // তখন উপরের ডিফল্ট প্রস্তাবনাই (৪+→৫+→প্রথম) থাকবে
              if (!p || p.warning) return row;
              return {
                ...row,
                newClass:
                  classLabel(p.currentClass || p.newClass) || row.newClass,
                newSection: p.currentSection || p.newSection || row.newSection,
                newRoll:
                  p.currentRoll ?? p.newRoll
                    ? toBengaliDigits(p.currentRoll ?? p.newRoll)
                    : row.newRoll,
                status: p.status || row.status,
              };
            });
          }
        }
      } catch {
        // preview না পেলেও ডিফল্ট প্রস্তাবনা দিয়ে কাজ চলবে
      }

      setRows(nextRows);
    } catch {
      setLoadError(
        "সার্ভারের সঙ্গে যোগাযোগ করা যায়নি। একটু পরে আবার চেষ্টা করুন।"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) load();
    else if (!isPending) setLoading(false);
  }, [user, isPending, load]);

  const updateRow = (studentId, patch) =>
    setRows((prev) =>
      prev.map((row) =>
        row.student.studentId === studentId ? { ...row, ...patch } : row
      )
    );

  // একই শ্রেণি+শাখায় একই রোল দুইবার হলে সতর্কতা
  const duplicateKeys = useMemo(() => {
    const seen = new Map();
    const dup = new Set();
    rows.forEach((row) => {
      if (row.status !== "active") return;
      const roll = normalizeDigits(row.newRoll);
      if (!roll) return;
      const key = `${row.newClass}|${row.newSection}|${Number(roll)}`;
      if (seen.has(key)) {
        dup.add(key);
      } else {
        seen.set(key, row.student.studentId);
      }
    });
    return dup;
  }, [rows]);

  const isDuplicateRow = (row) => {
    if (row.status !== "active") return false;
    const roll = normalizeDigits(row.newRoll);
    if (!roll) return false;
    return duplicateKeys.has(
      `${row.newClass}|${row.newSection}|${Number(roll)}`
    );
  };

  const missingRoll = rows.some(
    (row) => row.status === "active" && normalizeDigits(row.newRoll) === ""
  );
  const hasDuplicates = duplicateKeys.size > 0;
  const yearsValid =
    /^\d{4}$/.test(normalizeDigits(fromYear)) &&
    /^\d{4}$/.test(normalizeDigits(toYear));
  const canSubmit =
    rows.length > 0 && !hasDuplicates && !missingRoll && yearsValid;

  const summary = useMemo(() => {
    const byClass = {};
    let graduated = 0;
    let left = 0;
    let repeaters = 0;
    rows.forEach((row) => {
      if (row.status === "graduated") graduated += 1;
      else if (row.status === "left") left += 1;
      else {
        byClass[row.newClass] = (byClass[row.newClass] || 0) + 1;
        if (row.newClass === classLabel(row.student.currentClass))
          repeaters += 1;
      }
    });
    return { byClass, graduated, left, repeaters };
  }, [rows]);

  const grouped = useMemo(() => {
    const groups = new Map();
    rows.forEach((row) => {
      const label = classLabel(row.student.currentClass) || "অজানা শ্রেণি";
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(row);
    });
    return [...groups.entries()].sort(
      (a, b) => classIndex(a[0]) - classIndex(b[0])
    );
  }, [rows]);

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitError("");
    try {
      const changes = rows.map((row) => ({
        studentId: row.student.studentId,
        currentClass: row.newClass,
        currentSection: row.newSection,
        currentRoll:
          row.status === "active"
            ? Number(normalizeDigits(row.newRoll))
            : normalizeDigits(row.newRoll) === ""
              ? null
              : Number(normalizeDigits(row.newRoll)),
        status: row.status,
      }));
      const { ok, data } = await apiFetch("/promote", {
        method: "POST",
        body: JSON.stringify({
          fromYear: Number(normalizeDigits(fromYear)),
          toYear: Number(normalizeDigits(toYear)),
          changes,
        }),
      });
      if (!ok) {
        setSubmitError(data?.message || "প্রমোশন সম্পন্ন করা যায়নি।");
        toastError(data?.message || "প্রমোশন সম্পন্ন করা যায়নি।");
        return;
      }
      setShowSummary(false);
      toastSuccess(
        data?.message ||
          `${toBengaliDigits(normalizeDigits(toYear))} শিক্ষাবর্ষের প্রমোশন সম্পন্ন হয়েছে।`
      );
      await load();
    } catch {
      setSubmitError("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUndo = async () => {
    setSubmitting(true);
    setSubmitError("");
    try {
      const { ok, data } = await apiFetch("/promote/undo", {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (!ok) {
        setSubmitError(
          data?.message || "সর্বশেষ প্রমোশন বাতিল করা যায়নি।"
        );
        toastError(data?.message || "সর্বশেষ প্রমোশন বাতিল করা যায়নি।");
        return;
      }
      setShowUndo(false);
      toastSuccess(data?.message || "সর্বশেষ প্রমোশন বাতিল করা হয়েছে।");
      await load();
    } catch {
      setSubmitError("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setSubmitting(false);
    }
  };

  if (isPending || (user && loading)) {
    return <PageLoader title="প্রমোশনের তথ্য লোড হচ্ছে…" />;
  }

  if (!user || loadError === "unauthorized") {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="mb-3 text-2xl font-bold">শ্রেণি উত্তীর্ণ (প্রমোশন)</h1>
        <p className="mb-6 text-slate-600 dark:text-slate-300">
          এই পেজটি শুধু লগইন করা ব্যবহারকারীদের জন্য। প্রমোশন দিতে আগে
          লগইন করুন।
        </p>
        <Link
          href="/login"
          className="inline-block rounded-xl bg-green-700 px-6 py-2.5 font-bold text-white hover:bg-green-800"
        >
          লগইন করুন
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold md:text-3xl">
            শ্রেণি উত্তীর্ণ (প্রমোশন)
          </h1>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            অধ্যয়নরত {toBengaliDigits(rows.length)} জন শিক্ষার্থী। নতুন
            শ্রেণি, শাখা ও রোল যাচাই করে তারপর প্রমোশন দিন। একই শ্রেণিতে
            রাখতে চাইলে (রিপিটার) নতুন শ্রেণিতে আগের শ্রেণিটিই বেছে নিন।
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/student-info"
            className="rounded-xl border border-green-700 px-4 py-2.5 font-bold text-green-700 hover:bg-green-50 dark:text-green-400"
          >
            শিক্ষার্থীর তথ্য
          </Link>
          <button
            onClick={() => {
              setSubmitError("");
              setShowUndo(true);
            }}
            className="rounded-xl border border-red-600 px-4 py-2.5 font-bold text-red-700 hover:bg-red-50 dark:text-red-400"
          >
            সর্বশেষ প্রমোশন বাতিল করুন
          </button>
        </div>
      </div>

      {notice && (
        <p className="mb-4 rounded-xl bg-green-50 px-4 py-3 font-medium text-green-800 dark:bg-green-900/30 dark:text-green-200">
          {notice}
        </p>
      )}

      {loadError && (
        <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-red-800 dark:bg-red-900/30 dark:text-red-200">
          <p>{loadError}</p>
          <button
            onClick={load}
            className="mt-2 rounded-lg bg-red-700 px-4 py-1.5 font-bold text-white"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {!loadError && rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 px-6 py-14 text-center dark:border-slate-600">
          <p className="text-lg font-semibold">
            প্রমোশন দেওয়ার মতো অধ্যয়নরত শিক্ষার্থী নেই
          </p>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            শিক্ষার্থীর তথ্য আমদানি (import) এখনো করা হয়নি, অথবা সবাই
            ইতিমধ্যে উত্তীর্ণ/চলে গেছে।
          </p>
        </div>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-end gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div>
              <label className="mb-1 block text-sm font-semibold">
                বর্তমান শিক্ষাবর্ষ (from) <span className="text-red-500">*</span>
              </label>
              <input
                className={`${inputCls} w-28`}
                value={fromYear}
                onChange={(e) => setFromYear(e.target.value)}
                placeholder="২০২৬"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">
                নতুন শিক্ষাবর্ষ (to) <span className="text-red-500">*</span>
              </label>
              <input
                className={`${inputCls} w-28`}
                value={toYear}
                onChange={(e) => setToYear(e.target.value)}
                placeholder="২০২৭"
              />
            </div>
            <p className="text-sm text-slate-500">
              বাংলা বা ইংরেজি সংখ্যায় লেখা যাবে।
            </p>
          </div>

          {hasDuplicates && (
            <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-200">
              সতর্কতা: একই শ্রেণি ও শাখায় একই রোল একাধিক শিক্ষার্থীর জন্য
              দেওয়া হয়েছে (লাল রঙে চিহ্নিত)। রোল ঠিক না করা পর্যন্ত
              প্রমোশন দেওয়া যাবে না।
            </p>
          )}
          {missingRoll && (
            <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
              অধ্যয়নরত শিক্ষার্থীদের সবার নতুন রোল দিন।
            </p>
          )}

          {grouped.map(([label, groupRows]) => (
            <section key={label} className="mb-8">
              <h2 className="mb-3 text-lg font-bold">
                {classDisplayLabel(label)} ({toBengaliDigits(groupRows.length)} জন)
              </h2>
              <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
                <table className="w-full min-w-[860px] text-left">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                      {[
                        "আইডি",
                        "নাম",
                        "বর্তমান শাখা/রোল",
                        "নতুন শ্রেণি",
                        "নতুন শাখা",
                        "নতুন রোল",
                        "অবস্থা",
                        "কাজ",
                      ].map((h) => (
                        <th key={h} className="px-3 py-3 font-bold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {groupRows.map((row) => {
                      const dup = isDuplicateRow(row);
                      const inactive = row.status !== "active";
                      return (
                        <tr
                          key={row.student.studentId}
                          className={`border-b border-slate-100 last:border-0 dark:border-slate-800 ${
                            dup
                              ? "bg-red-50 dark:bg-red-900/20"
                              : inactive
                                ? "opacity-60"
                                : ""
                          }`}
                        >
                          <td className="px-3 py-2 font-semibold">
                            {formatStudentId(row.student.studentId)}
                          </td>
                          <td className="px-3 py-2">{row.student.name}</td>
                          <td className="px-3 py-2">
                            {row.student.currentSection || "—"} /{" "}
                            {row.student.currentRoll == null
                              ? "—"
                              : toBengaliDigits(row.student.currentRoll)}
                          </td>
                          <td className="px-3 py-2">
                            <select
                              className={inputCls}
                              value={row.newClass}
                              disabled={inactive}
                              onChange={(e) =>
                                updateRow(row.student.studentId, {
                                  newClass: e.target.value,
                                })
                              }
                            >
                              {CLASS_OPTIONS.map((c) => (
                                <option key={c.value} value={c.value}>
                                  {c.label}
                                  {c.value ===
                                  classLabel(row.student.currentClass)
                                    ? " (একই শ্রেণি)"
                                    : ""}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-2">
                            <select
                              className={inputCls}
                              value={row.newSection}
                              disabled={inactive}
                              onChange={(e) =>
                                updateRow(row.student.studentId, {
                                  newSection: e.target.value,
                                })
                              }
                            >
                              {SECTIONS.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-2">
                            <input
                              className={`${inputCls} w-20 ${
                                dup
                                  ? "border-red-500 bg-red-50 font-bold text-red-700"
                                  : ""
                              }`}
                              value={row.newRoll}
                              disabled={inactive}
                              inputMode="numeric"
                              onChange={(e) =>
                                updateRow(row.student.studentId, {
                                  newRoll: sanitizeDigits(e.target.value),
                                })
                              }
                              placeholder="রোল"
                            />
                            {dup && (
                              <p className="mt-1 text-xs font-semibold text-red-600">
                                এই রোলটি ইতিমধ্যে দেওয়া হয়েছে
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <select
                              className={inputCls}
                              value={row.status}
                              onChange={(e) =>
                                updateRow(row.student.studentId, {
                                  status: e.target.value,
                                })
                              }
                            >
                              {STATUSES.map((s) => (
                                <option key={s.value} value={s.value}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-2">
                            {row.status !== "left" ? (
                              <button
                                onClick={() =>
                                  updateRow(row.student.studentId, {
                                    status: "left",
                                  })
                                }
                                className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-bold text-red-700 hover:bg-red-50 dark:text-red-400"
                              >
                                প্রমোশন থেকে বাদ দিন
                              </button>
                            ) : (
                              <button
                                onClick={() =>
                                  updateRow(row.student.studentId, {
                                    status: "active",
                                  })
                                }
                                className="rounded-lg border border-green-300 px-3 py-1.5 text-sm font-bold text-green-700 hover:bg-green-50 dark:text-green-400"
                              >
                                ফিরিয়ে আনুন
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ))}

          <div className="sticky bottom-4 flex justify-end">
            <button
              onClick={() => {
                setSubmitError("");
                setShowSummary(true);
              }}
              disabled={!canSubmit}
              className="rounded-xl bg-green-700 px-8 py-3 font-bold text-white shadow-lg hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              প্রমোশন নিশ্চিত করুন
            </button>
          </div>
        </>
      )}

      {showSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <button
              type="button"
              aria-label="বন্ধ করুন"
              onClick={() => setShowSummary(false)}
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-xl font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              ✕
            </button>
            <h2 className="mb-3 pr-10 text-lg font-bold">প্রমোশনের সারসংক্ষেপ</h2>
            <p className="mb-3 text-slate-600 dark:text-slate-300">
              {toBengaliDigits(normalizeDigits(fromYear))} শিক্ষাবর্ষ থেকে{" "}
              {toBengaliDigits(normalizeDigits(toYear))} শিক্ষাবর্ষে মোট{" "}
              {toBengaliDigits(rows.length)} জন শিক্ষার্থীর তথ্য হালনাগাদ
              হবে:
            </p>
            <ul className="mb-3 space-y-1">
              {CLASSES.filter((c) => summary.byClass[c]).map((c) => (
                <li key={c}>
                  • {classDisplayLabel(c)}তে: {toBengaliDigits(summary.byClass[c])} জন
                </li>
              ))}
              {summary.repeaters > 0 && (
                <li>
                  • একই শ্রেণিতে থাকবে (রিপিটার):{" "}
                  {toBengaliDigits(summary.repeaters)} জন
                </li>
              )}
              <li>• উত্তীর্ণ (graduated): {toBengaliDigits(summary.graduated)} জন</li>
              <li>• চলে গেছে (left): {toBengaliDigits(summary.left)} জন</li>
            </ul>
            <p className="text-sm text-slate-500">
              ভুল হলে পরে “সর্বশেষ প্রমোশন বাতিল করুন” দিয়ে ফিরিয়ে আনা
              যাবে।
            </p>
            {submitError && (
              <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-200">
                {submitError}
              </p>
            )}
            <div className="mt-5 flex gap-2">
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="rounded-xl bg-green-700 px-6 py-2.5 font-bold text-white hover:bg-green-800 disabled:opacity-50"
              >
                {submitting ? <ButtonSpinner label="প্রমোশন হচ্ছে…" /> : "হ্যাঁ, প্রমোশন দিন"}
              </button>
              <button
                onClick={() => setShowSummary(false)}
                className="rounded-xl border border-slate-300 px-6 py-2.5 font-bold dark:border-slate-600"
              >
                বাতিল
              </button>
            </div>
          </div>
        </div>
      )}

      {showUndo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <button
              type="button"
              aria-label="বন্ধ করুন"
              onClick={() => setShowUndo(false)}
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-xl font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              ✕
            </button>
            <h2 className="mb-3 pr-10 text-lg font-bold">
              সর্বশেষ প্রমোশন বাতিল করবেন?
            </h2>
            <p className="text-slate-600 dark:text-slate-300">
              সর্বশেষ প্রমোশনের আগের শ্রেণি, শাখা, রোল ও অবস্থা ফিরিয়ে আনা
              হবে।
            </p>
            {submitError && (
              <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-200">
                {submitError}
              </p>
            )}
            <div className="mt-5 flex gap-2">
              <button
                onClick={handleUndo}
                disabled={submitting}
                className="rounded-xl bg-red-700 px-6 py-2.5 font-bold text-white hover:bg-red-800 disabled:opacity-50"
              >
                {submitting ? <ButtonSpinner label="বাতিল হচ্ছে…" /> : "হ্যাঁ, বাতিল করুন"}
              </button>
              <button
                onClick={() => setShowUndo(false)}
                className="rounded-xl border border-slate-300 px-6 py-2.5 font-bold dark:border-slate-600"
              >
                না
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
