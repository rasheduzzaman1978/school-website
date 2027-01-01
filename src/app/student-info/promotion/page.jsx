"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { PageLoader, ButtonSpinner } from "@/components/Loader";
import { toastSuccess, toastError } from "@/lib/toast";
import { sanitizeDigits } from "@/lib/marks";
import { DEFAULT_ACADEMIC_YEAR } from "@/lib/academic-year-default";
import { useCurrentAcademicYear } from "@/lib/useCurrentAcademicYear";
import {
  CLASS_OPTIONS,
  CLASSES,
  SECTIONS,
  SECTION_NA,
  sectionDisplay,
  STATUSES,
  isCurrentStatus,
  normalizeStatus,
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
// নতুন শ্রেণি+শাখায় ফাঁকা রোলের ক্রমে নতুন রোল।
// ইতিমধ্যে নতুন শিক্ষাবর্ষে থাকা শিক্ষার্থী বাদ (আবার প্রমোশন নয়),
// তাদের রোল দখল করা ধরা হয়।
function buildRows(students, toYearNum) {
  const occupied = new Set();
  let alreadyCount = 0;
  students.forEach((st) => {
    if (Number(st.academicYear) >= toYearNum) {
      if (isCurrentStatus(st.status)) alreadyCount += 1;
      if (isCurrentStatus(st.status) && st.currentRoll != null)
        occupied.add(
          `${classLabel(st.currentClass)}|${st.currentSection}|${Number(st.currentRoll)}`
        );
    }
  });
  const active = sortStudents(
    students.filter(
      (st) =>
        isCurrentStatus(st.status) &&
        !(Number(st.academicYear) >= toYearNum)
    )
  );
  const counters = {};
  const rows = active.map((student) => {
    const idx = classIndex(student.currentClass);
    if (idx >= CLASSES.length - 1) {
      return {
        student,
        newClass: classLabel(student.currentClass) || "পঞ্চম",
        newSection: student.currentSection || SECTION_NA,
        newRoll: "",
        status: "completed",
      };
    }
    const newClass = CLASSES[Math.max(idx, 0) + 1] || "প্রথম";
    const newSection = SECTIONS.includes(student.currentSection)
      ? student.currentSection
      : SECTION_NA;
    const key = `${newClass}|${newSection}`;
    let roll = (counters[key] || 0) + 1;
    while (occupied.has(`${key}|${roll}`)) roll += 1;
    counters[key] = roll;
    return {
      student,
      newClass,
      newSection,
      newRoll: toBengaliDigits(roll),
      status: "promoted",
    };
  });
  return { rows, alreadyCount, occupied };
}

const MODES = [
  { value: "all", label: "সব শ্রেণি একসঙ্গে" },
  { value: "class", label: "শ্রেণিভিত্তিক" },
  { value: "section", label: "শাখাভিত্তিক" },
];
const MODE_LABELS = {
  all: "সব শ্রেণি একসঙ্গে",
  class: "শ্রেণিভিত্তিক",
  section: "শাখাভিত্তিক",
  single: "একজন একজন করে",
};

export default function PromotionPage() {
  const currentYear = useCurrentAcademicYear();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;

  const [rows, setRows] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [alreadyCount, setAlreadyCount] = useState(0);
  const [occupied, setOccupied] = useState(new Set());
  const [mode, setMode] = useState("all");
  const [scopeClass, setScopeClass] = useState("");
  const [scopeSection, setScopeSection] = useState("ক");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  // প্রমোশন বর্তমান শিক্ষাবর্ষ (ডিফল্ট ২০২৬) থেকে পরের শিক্ষাবর্ষে
  const [fromYear, setFromYear] = useState(
    toBengaliDigits(DEFAULT_ACADEMIC_YEAR)
  );
  const [toYear, setToYear] = useState(
    toBengaliDigits(DEFAULT_ACADEMIC_YEAR + 1)
  );
  useEffect(() => {
    setFromYear(toBengaliDigits(currentYear));
    setToYear(toBengaliDigits(currentYear + 1));
  }, [currentYear]);
  const [showSummary, setShowSummary] = useState(false);
  const [showUndo, setShowUndo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [promotionEnabled, setPromotionEnabled] = useState(false);
  const [toggleBusy, setToggleBusy] = useState(false);

  useEffect(() => {
    fetch("/api/promotion-settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setPromotionEnabled(d?.enabled === true))
      .catch(() => {});
  }, []);

  const togglePromotion = async () => {
    const next = !promotionEnabled;
    if (!window.confirm(next ? "প্রমোশন চালু করবেন? বার্ষিক পরীক্ষার পর চালু করা উচিত।" : "প্রমোশন বন্ধ করবেন? বন্ধ থাকলে কেউ প্রমোশন দিতে পারবেন না।")) return;
    setToggleBusy(true);
    try {
      const res = await fetch("/api/promotion-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "সুইচ বদলানো যায়নি।");
      setPromotionEnabled(data.enabled === true);
      toastSuccess(data.message || "সংরক্ষণ হয়েছে।");
    } catch (e) {
      toastError(e.message);
    } finally {
      setToggleBusy(false);
    }
  };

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
      setAllStudents(students);
      try {
        const h = await apiFetch("/promote/history");
        if (h.ok) setHistory(h.data?.history || []);
      } catch {}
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

  const toYearNum = Number(normalizeDigits(toYear)) || 0;
  useEffect(() => {
    if (!allStudents.length || !toYearNum) return;
    const built = buildRows(allStudents, toYearNum);
    setRows(built.rows);
    setAlreadyCount(built.alreadyCount);
    setOccupied(built.occupied);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allStudents, toYearNum]);

  const visibleRows = useMemo(
    () =>
      rows.filter((row) => {
        if (mode === "class")
          return classLabel(row.student.currentClass) === scopeClass;
        if (mode === "section")
          return (
            classLabel(row.student.currentClass) === scopeClass &&
            row.student.currentSection === scopeSection
          );
        return true;
      }),
    [rows, mode, scopeClass, scopeSection]
  );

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
    visibleRows.forEach((row) => {
      if (!isCurrentStatus(row.status)) return;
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
  }, [visibleRows]);

  const isDuplicateRow = (row) => {
    if (!isCurrentStatus(row.status)) return false;
    const roll = normalizeDigits(row.newRoll);
    if (!roll) return false;
    const key = `${row.newClass}|${row.newSection}|${Number(roll)}`;
    return duplicateKeys.has(key) || occupied.has(key);
  };

  const missingRoll = visibleRows.some(
    (row) => isCurrentStatus(row.status) && normalizeDigits(row.newRoll) === ""
  );
  const hasDuplicates = duplicateKeys.size > 0;
  const yearsValid =
    /^\d{4}$/.test(normalizeDigits(fromYear)) &&
    /^\d{4}$/.test(normalizeDigits(toYear));
  const canSubmit =
    promotionEnabled &&
    visibleRows.length > 0 && !hasDuplicates && !missingRoll && yearsValid;

  const summary = useMemo(() => {
    const byClass = {};
    let graduated = 0;
    let left = 0;
    let repeaters = 0;
    visibleRows.forEach((row) => {
      if (row.status === "completed") graduated += 1;
      else if (row.status === "left") left += 1;
      else {
        byClass[row.newClass] = (byClass[row.newClass] || 0) + 1;
        if (row.newClass === classLabel(row.student.currentClass))
          repeaters += 1;
      }
    });
    return { byClass, graduated, left, repeaters };
  }, [visibleRows]);

  const grouped = useMemo(() => {
    const groups = new Map();
    visibleRows.forEach((row) => {
      const label = classLabel(row.student.currentClass) || "অজানা শ্রেণি";
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(row);
    });
    return [...groups.entries()].sort(
      (a, b) => classIndex(a[0]) - classIndex(b[0])
    );
  }, [visibleRows]);

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitError("");
    try {
      const changes = visibleRows.map((row) => ({
        studentId: row.student.studentId,
        currentClass: row.newClass,
        currentSection: row.newSection,
        currentRoll:
          isCurrentStatus(row.status)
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
          mode,
          scope:
            mode === "all"
              ? "সব শ্রেণি"
              : mode === "class"
                ? scopeClass
                : `${scopeClass} ${scopeSection} শাখা`,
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
            প্রমোশনের অপেক্ষায় {toBengaliDigits(rows.length)} জন, এই মোডে {toBengaliDigits(visibleRows.length)} জন। একজন একজন করে দিতে শিক্ষার্থী তথ্যের তালিকায় প্রত্যেকের পাশের “প্রমোশন” বাটন ব্যবহার করুন। প্রমোশনের পরেও শিক্ষার্থীর তথ্য সম্পাদনা করে শ্রেণি/শাখা/রোল/শিক্ষাবর্ষ/অবস্থা বদলানো যাবে। নতুন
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
            disabled={!history.some((log) => !log.undone)}
            title={history.some((log) => !log.undone) ? "সর্বশেষ প্রমোশন বাতিল করুন" : "ফিরিয়ে আনার মতো কোনো প্রমোশন নেই"}
            className="rounded-xl border border-red-600 px-4 py-2.5 font-bold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-400"
          >
            সর্বশেষ প্রমোশন বাতিল করুন
          </button>
        </div>
      </div>

      <div className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${promotionEnabled ? "border-green-300 bg-green-50 dark:border-green-800 dark:bg-green-900/20" : "border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/20"}`}>
        <p className="font-bold">
          {promotionEnabled ? "🟢 প্রমোশন চালু আছে" : "🔒 প্রমোশন বন্ধ আছে — প্রমোশন বার্ষিক পরীক্ষার পর চালু হবে"}
        </p>
        <button
          type="button"
          onClick={togglePromotion}
          disabled={toggleBusy}
          role="switch"
          aria-checked={promotionEnabled}
          aria-label="প্রমোশন চালু/বন্ধ"
          className={`relative h-8 w-16 shrink-0 rounded-full transition disabled:opacity-50 ${promotionEnabled ? "bg-green-600" : "bg-slate-400"}`}
        >
          <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${promotionEnabled ? "left-9" : "left-1"}`} />
        </button>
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
            ইতিমধ্যে পঞ্চম শ্রেণি সমাপ্ত/অন্যত্র চলে গেছে।
          </p>
        </div>
      ) : (
        <>
          <div className="mb-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap gap-2">
              {MODES.map((m) => (
                <button key={m.value} onClick={() => setMode(m.value)}
                  className={`rounded-xl px-4 py-2 font-bold ${mode === m.value ? "bg-green-700 text-white" : "border border-green-700 text-green-700 dark:text-green-400"}`}>
                  {m.label}
                </button>
              ))}
            </div>
            {mode !== "all" && (
              <div className="mb-4 flex flex-wrap gap-4">
                <div>
                  <label className="mb-1 block text-sm font-semibold">শ্রেণি <span className="text-red-500">*</span></label>
                  <select className={inputCls} value={scopeClass} onChange={(e) => setScopeClass(e.target.value)}>
                    <option value="">শ্রেণি বেছে নিন</option>
                    {CLASS_OPTIONS.map((c) => (<option key={c.value} value={c.value}>{c.label}</option>))}
                  </select>
                </div>
                {mode === "section" && (
                  <div>
                    <label className="mb-1 block text-sm font-semibold">শাখা</label>
                    <select className={inputCls} value={scopeSection} onChange={(e) => setScopeSection(e.target.value)}>
                      {SECTIONS.map((sec) => (<option key={sec} value={sec}>{sec}</option>))}
                    </select>
                  </div>
                )}
              </div>
            )}
            {alreadyCount > 0 && (
              <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
                {toBengaliDigits(alreadyCount)} জন ইতিমধ্যে {toBengaliDigits(toYearNum)} শিক্ষাবর্ষে আছেন—তাদের আবার প্রমোশন দেওয়া হবে না (বাদ দেওয়া হয়েছে)।
              </p>
            )}
          <div className="flex flex-wrap items-end gap-4">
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
              বাংলা বা ইংরেজি সংখ্যায় লেখা যাবে। শিক্ষাবর্ষ বদলালে তালিকা নতুন করে সাজবে।
            </p>
          </div>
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

          {visibleRows.length === 0 && (
            <p className="mb-4 rounded-xl bg-slate-100 px-4 py-3 font-semibold dark:bg-slate-800">
              এই মোডে প্রমোশন দেওয়ার মতো শিক্ষার্থী নেই{mode !== "all" && !scopeClass ? "—আগে শ্রেণি বেছে নিন" : ""}।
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
                      const inactive = !isCurrentStatus(row.status);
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
                            {sectionDisplay(row.student.currentSection)} /{" "}
                            {row.student.currentRoll == null
                              ? "—"
                              : toBengaliDigits(row.student.currentRoll)}
                          </td>
                          <td className="px-3 py-2">
                            <select
                              className={inputCls}
                              value={row.newClass}
                              disabled={inactive}
                              onChange={(e) => {
                                const nc = e.target.value;
                                const oi = classIndex(row.student.currentClass);
                                const ni = classIndex(nc);
                                updateRow(row.student.studentId, {
                                  newClass: nc,
                                  status: ni > oi ? "promoted" : ni === oi ? "repeat" : row.status,
                                });
                              }}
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
                                    status: row.newClass === classLabel(row.student.currentClass) ? "repeat" : "promoted",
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

          <div className="sticky bottom-6 z-40 flex justify-start pl-2">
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

      {history.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-bold">প্রমোশনের ইতিহাস</h2>
          <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <table className="w-full min-w-[640px] text-left">
              <thead><tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                {["তারিখ ও সময়","মোড","পরিধি","শিক্ষাবর্ষ","শিক্ষার্থী","অবস্থা"].map((h)=>(<th key={h} className="px-3 py-3 font-bold">{h}</th>))}
              </tr></thead>
              <tbody>
                {history.map((log) => (
                  <tr key={log._id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                    <td className="px-3 py-2">{log.createdAt ? toBengaliDigits(new Date(log.createdAt).toLocaleString("en-GB",{timeZone:"Asia/Dhaka",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})) : "—"}</td>
                    <td className="px-3 py-2">{MODE_LABELS[log.mode] || "সব শ্রেণি একসঙ্গে"}</td>
                    <td className="px-3 py-2">{log.scope || "—"}</td>
                    <td className="px-3 py-2">{log.fromYear ? toBengaliDigits(log.fromYear) : "—"} → {toBengaliDigits(log.toYear)}</td>
                    <td className="px-3 py-2">{toBengaliDigits(log.changeCount || 0)} জন</td>
                    <td className="px-3 py-2">{log.undone ? "বাতিল করা হয়েছে" : "কার্যকর"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-slate-500">ভুল হলে উপরের “সর্বশেষ প্রমোশন বাতিল করুন” দিয়ে শেষ ব্যাচ ফিরিয়ে আনা যাবে; একজন-দুজনের ভুল শিক্ষার্থীর তথ্য সম্পাদনা করেই ঠিক করা যাবে।</p>
        </section>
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
              {toBengaliDigits(visibleRows.length)} জন শিক্ষার্থীর তথ্য হালনাগাদ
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
                  • পুনরাবৃত্তি (একই শ্রেণিতে থাকবে):{" "}
                  {toBengaliDigits(summary.repeaters)} জন
                </li>
              )}
              <li>• পঞ্চম শ্রেণি সমাপ্ত: {toBengaliDigits(summary.graduated)} জন</li>
              <li>• অন্যত্র চলে গেছে: {toBengaliDigits(summary.left)} জন</li>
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
