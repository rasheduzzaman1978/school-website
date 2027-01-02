"use client";

// হাজিরা: শিক্ষক/Admin শ্রেণি-শাখাভিত্তিক উপস্থিত/অনুপস্থিত দেবেন,
// অনুপস্থিতদের অভিভাবককে ফোন/SMS করা যাবে, মাসিক হাজিরা শীট
// প্রিন্ট/PDF হবে। শিক্ষার্থী নিজের মাসিক সারসংক্ষেপ দেখবে।

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DateInput from "@/components/DateInput";
import PaginationControls, { paginate } from "@/components/PaginationControls";
import { PageLoader, ButtonSpinner } from "@/components/Loader";
import { toastSuccess, toastError } from "@/lib/toast";
import { mobileMatchesQuery } from "@/lib/mobile";
import { useCurrentAcademicYear } from "@/lib/useCurrentAcademicYear";
import { CLASS_OPTIONS, classDisplayLabel, classLabel, isPrePrimaryClass } from "@/lib/classes";
import { toBengaliDigits, normalizeDigits } from "@/lib/studentId";
import { formatDobBn } from "@/lib/bengaliDateWords";
import { SCHOOL_BANNER } from "@/lib/schoolBanner";
import { downloadElementAsPdf } from "@/lib/downloadPdf";
import { monthWorkingDays, dayOffName, monthBreakdown, rangeBreakdown } from "@/lib/holidays";

const SECTIONS = ["ক", "খ", "প্রযোজ্য নয়"];
const sectionDisplay = (v) => (!v || v === "প্রযোজ্য নয়" ? "—" : v);
// প্রাক-প্রাথমিকে শাখা নেই: পুরনো ডাটায় শাখা "ক" থাকলেও
// হাজিরায় সব শিক্ষার্থী আসবে, শাখা ধরা হবে "প্রযোজ্য নয়"।
const effectiveSection = (className, section) =>
  isPrePrimaryClass(className) ? "প্রযোজ্য নয়" : String(section || "প্রযোজ্য নয়");
const MONTHS_BN = [
  "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
];
const bn = (v) => toBengaliDigits(v ?? "");
const todayDhaka = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
const inputCls =
  "rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-green-600 dark:border-slate-600 dark:bg-slate-800 dark:text-white";
const labelCls = "mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200";

const extractStudents = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.students)) return data.students;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};
const studentYear = (s) => Number(s.academicYear ?? s.year ?? 2026);
const guardianMobile = (s) =>
  normalizeDigits(s?.motherMobile || s?.fatherMobile || "").replace(/\D/g, "");
// লিঙ্গ: student-info-তে ছেলে/মেয়ে (কোথাও ছাত্র/ছাত্রী) হিসেবে থাকে
const genderKey = (g) => {
  const v = String(g || "").trim().toLowerCase();
  if (["ছেলে", "ছাত্র", "male", "boy", "m"].includes(v)) return "boy";
  if (["মেয়ে", "মেয়ে", "ছাত্রী", "female", "girl", "f"].includes(v)) return "girl";
  return "unknown";
};
// রেকর্ডের তালিকা থেকে উপস্থিত/অনুপস্থিতের ছেলে-মেয়ে ভাগ
const genderSplit = (records, genderById) => {
  const out = {
    present: { total: 0, boy: 0, girl: 0, unknown: 0 },
    absent: { total: 0, boy: 0, girl: 0, unknown: 0 },
  };
  (records || []).forEach((r) => {
    const bucket = r.status === "absent" ? out.absent : out.present;
    bucket.total += 1;
    bucket[genderById.get(String(r.studentId)) || "unknown"] += 1;
  });
  return out;
};
const WEEKDAYS_BN = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
const weekdayBn = (iso) =>
  WEEKDAYS_BN[new Date(`${iso}T00:00:00Z`).getUTCDay()] || "";
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];
const periodLabel = (n) => `${bn(n)}${["", "ম", "য়", "য়", "র্থ", "ম", "ষ্ঠ", "ম", "ম"][n] || "ম"} পিরিয়ড`;
const SUBJECTS = ["বাংলা", "ইংরেজি", "গণিত", "বাংলাদেশ ও বিশ্বপরিচয়", "প্রাথমিক বিজ্ঞান", "ধর্ম ও নৈতিক শিক্ষা", "শারীরিক শিক্ষা", "চারু ও কারুকলা", "সংগীত", "অন্যান্য"];
const splitText = (b) =>
  `${bn(b.total)} জন (ছেলে ${bn(b.boy)}, মেয়ে ${bn(b.girl)}${b.unknown ? `, অন্যান্য ${bn(b.unknown)}` : ""})`;

export default function AttendancePage() {
  const currentYear = useCurrentAcademicYear();
  const [role, setRole] = useState(null);
  const [myName, setMyName] = useState("");
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("take"); // take | summary | monthly | absence
  const [students, setStudents] = useState([]);
  const [date, setDate] = useState(todayDhaka());
  const [className, setClassName] = useState("প্রথম");
  const [section, setSection] = useState("ক");
  const [year, setYear] = useState(null);
  const effectiveYear = year ?? currentYear;
  const [statuses, setStatuses] = useState({}); // studentId -> present/absent
  const [savedRecord, setSavedRecord] = useState(null);
  const [saving, setSaving] = useState(false);
  const [summary, setSummary] = useState([]);
  const [month, setMonth] = useState(todayDhaka().slice(0, 7));
  const [monthly, setMonthly] = useState([]);
  const [monthlyAll, setMonthlyAll] = useState([]);
  const [mySummary, setMySummary] = useState(null);
  const [absentPage, setAbsentPage] = useState(1);
  const [absentPageSize, setAbsentPageSize] = useState("10");
  const [summaryClass, setSummaryClass] = useState("all"); // all = সব শ্রেণি
  const [summarySection, setSummarySection] = useState("all"); // all = সব শাখা
  const [monthlySummaryClass, setMonthlySummaryClass] = useState("all");
  const [monthlySummarySection, setMonthlySummarySection] = useState("all");
  const [sheetClass, setSheetClass] = useState("all"); // all = সব শ্রেণি
  const [sheetSection, setSheetSection] = useState("all"); // all = সব শাখা
  const [summaryPage, setSummaryPage] = useState(1);
  const [summaryPageSize, setSummaryPageSize] = useState("10");
  const sheetRef = useRef(null);
  const [schoolName, setSchoolName] = useState("গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়");
  // শিক্ষার্থীর অনুপস্থিতি ট্যাব
  const [absenceMode, setAbsenceMode] = useState("month"); // month | range
  const [absenceFrom, setAbsenceFrom] = useState(todayDhaka().slice(0, 8) + "01");
  const [absenceTo, setAbsenceTo] = useState(todayDhaka());
  const [absenceRecords, setAbsenceRecords] = useState([]);
  const [absenceStudentId, setAbsenceStudentId] = useState("");
  const [absenceSearch, setAbsenceSearch] = useState("");
  const [workingOverride, setWorkingOverride] = useState(null);
  const [workingInput, setWorkingInput] = useState("");
  const [workingSaving, setWorkingSaving] = useState(false);
  // বিষয়ভিত্তিক হাজিরা ট্যাব
  const [period, setPeriod] = useState(1);
  const [subject, setSubject] = useState("বাংলা");
  const [customSubject, setCustomSubject] = useState("");
  const [subStatuses, setSubStatuses] = useState({});
  const [subSaved, setSubSaved] = useState(null);
  const [subSaving, setSubSaving] = useState(false);
  const [subDay, setSubDay] = useState([]);
  const effectiveSubject = subject === "অন্যান্য" ? customSubject.trim() : subject;

  useEffect(() => {
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(async (me) => {
        const r = me?.role || null;
        setRole(r);
        setMyName(me?.user?.name || "");
        if (r === "admin" || r === "teacher") {
          const res = await fetch("/api/student-info", { cache: "no-store" });
          const data = await res.json().catch(() => null);
          const list = extractStudents(data).filter(
            (s) => !s.status || ["active","promoted","repeat"].includes(s.status)
          );
          setStudents(list);
          fetch("/api/school-settings", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
              const name = d?.settings?.name || d?.name || d?.data?.name;
              if (name) setSchoolName(name);
            })
            .catch(() => {});
          // হাজিরা বর্তমান শিক্ষাবর্ষের (ডিফল্ট ২০২৬) শিক্ষার্থীদের
          setYear(null);
        } else if (r === "student") {
          const res = await fetch("/api/attendance", { cache: "no-store" });
          setMySummary(await res.json().catch(() => null));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const classStudents = useMemo(
    () =>
      students
        .filter(
          (s) =>
            classLabel(s.currentClass) === className &&
            (isPrePrimaryClass(className) ||
              String(s.currentSection || "প্রযোজ্য নয়") === section) &&
            studentYear(s) === effectiveYear
        )
        .sort((a, b) => Number(a.currentRoll || 0) - Number(b.currentRoll || 0)),
    [students, className, section, effectiveYear]
  );

  const loadDay = useCallback(async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const res = await fetch(
      `/api/attendance?date=${date}&class=${encodeURIComponent(className)}&section=${encodeURIComponent(section)}`,
      { cache: "no-store" }
    );
    const data = await res.json().catch(() => null);
    const rec = data?.record || null;
    setSavedRecord(rec);
    const map = {};
    (rec?.records || []).forEach((r) => {
      map[String(r.studentId)] = r.status;
    });
    setStatuses(map);
  }, [date, className, section]);

  useEffect(() => {
    if (role === "admin" || role === "teacher") loadDay();
  }, [role, loadDay]);

  const loadSummary = useCallback(async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const res = await fetch(`/api/attendance?date=${date}`, { cache: "no-store" });
    const data = await res.json().catch(() => null);
    setSummary(data?.records || []);
  }, [date]);

  useEffect(() => {
    if (tab === "summary") loadSummary();
  }, [tab, loadSummary]);

  const loadMonthly = useCallback(async () => {
    const res = await fetch(
      `/api/attendance?month=${month}&class=${encodeURIComponent(className)}&section=${encodeURIComponent(section)}`,
      { cache: "no-store" }
    );
    const data = await res.json().catch(() => null);
    setMonthly(data?.records || []);
    const resAll = await fetch(`/api/attendance?month=${month}`, { cache: "no-store" });
    const dataAll = await resAll.json().catch(() => null);
    setMonthlyAll(dataAll?.records || []);
  }, [month, className, section]);

  useEffect(() => {
    if (tab === "monthly") loadMonthly();
  }, [tab, loadMonthly]);

  const loadAbsence = useCallback(async () => {
    const base = `class=${encodeURIComponent(className)}&section=${encodeURIComponent(section)}`;
    const url =
      absenceMode === "month"
        ? `/api/attendance?month=${month}&${base}`
        : `/api/attendance?from=${absenceFrom}&to=${absenceTo}&${base}`;
    const res = await fetch(url, { cache: "no-store" });
    const data = await res.json().catch(() => null);
    setAbsenceRecords(data?.records || []);
    if (absenceMode === "month") {
      const r2 = await fetch(`/api/attendance?workingDaysMonth=${month}`, { cache: "no-store" });
      const d2 = await r2.json().catch(() => null);
      setWorkingOverride(d2?.workingDaysOverride ?? null);
      setWorkingInput(
        d2?.workingDaysOverride === null || d2?.workingDaysOverride === undefined
          ? ""
          : String(d2.workingDaysOverride)
      );
    }
  }, [absenceMode, month, absenceFrom, absenceTo, className, section]);

  useEffect(() => {
    if (tab === "absence") loadAbsence();
  }, [tab, loadAbsence]);

  const saveWorkingOverride = async (clear = false) => {
    setWorkingSaving(true);
    try {
      const res = await fetch("/api/attendance", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          workingDays: clear ? null : normalizeDigits(workingInput).replace(/\D/g, ""),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.message || "সংরক্ষণ করা যায়নি।");
      setWorkingOverride(data.workingDaysOverride ?? null);
      if (clear) setWorkingInput("");
      toastSuccess(data.message || "সংরক্ষিত হয়েছে।");
    } catch (e) {
      toastError(e.message);
    } finally {
      setWorkingSaving(false);
    }
  };

  const statusOf = (s) => statuses[String(s.studentId)] || "present";
  const absentStudents = classStudents.filter((s) => statusOf(s) === "absent");

  const save = async () => {
    if (!classStudents.length) return toastError("এই শ্রেণি-শাখায় শিক্ষার্থী পাওয়া যায়নি।");
    setSaving(true);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          className,
          section,
          academicYear: effectiveYear,
          records: classStudents.map((s) => ({
            studentId: String(s.studentId),
            name: s.name,
            roll: s.currentRoll ?? "",
            status: statusOf(s),
          })),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.message || "সংরক্ষণ করা যায়নি।");
      setSavedRecord(data.record);
      toastSuccess(
        `${classDisplayLabel(className)} (শাখা ${sectionDisplay(section)}) হাজিরা সংরক্ষিত হয়েছে — উপস্থিত ${bn(data.record.presentCount)} জন, অনুপস্থিত ${bn(data.record.absentCount)} জন।`
      );
    } catch (e) {
      toastError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (rec) => {
    const d = rec?.date || date;
    const cn = rec?.className || className;
    const sec = rec?.section || section;
    if (!window.confirm(`${formatDobBn(d)} তারিখের ${classDisplayLabel(cn)} (শাখা ${sectionDisplay(sec)}) হাজিরা মুছে ফেলবেন? এটি আর ফিরে পাওয়া যাবে না।`)) return;
    try {
      const res = await fetch("/api/attendance", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: d, className: cn, section: sec }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.message || "মুছে ফেলা যায়নি।");
      toastSuccess(data.message || "হাজিরা মুছে ফেলা হয়েছে।");
      setSavedRecord(null);
      setStatuses({});
      setSummary((prev) => prev.filter((x) => !(x.date === d && classLabel(x.className) === classLabel(cn) && String(x.section) === String(sec))));
    } catch (e) {
      toastError(e.message);
    }
  };

  const loadSubject = useCallback(async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const res = await fetch(
      `/api/subject-attendance?date=${date}&class=${encodeURIComponent(className)}&section=${encodeURIComponent(section)}&period=${period}`,
      { cache: "no-store" }
    );
    const data = await res.json().catch(() => null);
    const rec = data?.record || null;
    setSubSaved(rec);
    const map = {};
    (rec?.records || []).forEach((r) => { map[String(r.studentId)] = r.status; });
    setSubStatuses(map);
    if (rec?.subject) {
      if (SUBJECTS.includes(rec.subject)) { setSubject(rec.subject); setCustomSubject(""); }
      else { setSubject("অন্যান্য"); setCustomSubject(rec.subject); }
    }
    const resDay = await fetch(`/api/subject-attendance?date=${date}`, { cache: "no-store" });
    const dataDay = await resDay.json().catch(() => null);
    setSubDay(dataDay?.records || []);
  }, [date, className, section, period]);

  useEffect(() => {
    if (tab === "subject" && (role === "admin" || role === "teacher")) loadSubject();
  }, [tab, role, loadSubject]);

  const subStatusOf = (st) => subStatuses[String(st.studentId)] || "present";
  const subAbsent = classStudents.filter((st) => subStatusOf(st) === "absent");

  const saveSubject = async () => {
    if (!classStudents.length) return toastError("এই শ্রেণি-শাখায় শিক্ষার্থী পাওয়া যায়নি।");
    if (!effectiveSubject) return toastError("বিষয়ের নাম লিখুন।");
    setSubSaving(true);
    try {
      const res = await fetch("/api/subject-attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date, className, section, period, subject: effectiveSubject,
          academicYear: effectiveYear,
          records: classStudents.map((st) => ({
            studentId: String(st.studentId), name: st.name,
            roll: st.currentRoll ?? "", status: subStatusOf(st),
          })),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.message || "সংরক্ষণ করা যায়নি।");
      setSubSaved(data.record);
      toastSuccess(`${periodLabel(period)} (${effectiveSubject}) হাজিরা সংরক্ষিত হয়েছে — উপস্থিত ${bn(data.record.presentCount)} জন, অনুপস্থিত ${bn(data.record.absentCount)} জন।`);
      loadSubject();
    } catch (e) { toastError(e.message); } finally { setSubSaving(false); }
  };

  const deleteSubject = async (rec) => {
    const d = rec?.date || date, cn = rec?.className || className;
    const sec = rec?.section || section, per = rec?.period || period;
    if (!window.confirm(`${formatDobBn(d)} তারিখের ${classDisplayLabel(cn)} (শাখা ${sectionDisplay(sec)}) ${periodLabel(per)}-এর বিষয়ভিত্তিক হাজিরা মুছে ফেলবেন? এটি আর ফিরে পাওয়া যাবে না।`)) return;
    try {
      const res = await fetch("/api/subject-attendance", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: d, className: cn, section: sec, period: per }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.message || "মুছে ফেলা যায়নি।");
      toastSuccess(data.message || "মুছে ফেলা হয়েছে।");
      loadSubject();
    } catch (e) { toastError(e.message); }
  };

  const genderById = useMemo(() => {
    const map = new Map();
    students.forEach((s) => map.set(String(s.studentId), genderKey(s.gender)));
    return map;
  }, [students]);
  // মাসের সারসংক্ষেপ: শ্রেণি-শাখাভিত্তিক ও সব শ্রেণি মিলে ছেলে-মেয়ে ভাগসহ
  const monthlyByClass = useMemo(() => {
    const groups = new Map();
    monthlyAll.forEach((r) => {
      const sec = effectiveSection(r.className, r.section);
      const key = `${r.className}|${sec}`;
      if (!groups.has(key))
        groups.set(key, { className: r.className, section: sec, records: [], days: 0 });
      const g = groups.get(key);
      g.records.push(...(r.records || []));
      g.days += 1;
    });
    return [...groups.values()]
      .map((g) => ({ ...g, split: genderSplit(g.records, genderById) }))
      .sort((a, b) => String(a.className).localeCompare(String(b.className), "bn") || String(a.section).localeCompare(String(b.section), "bn"));
  }, [monthlyAll, genderById]);
  if (loading) return <PageLoader />;

  if (!role) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-lg font-semibold">এটা দেখতে লগইন করতে হবে</p>
        <a href="/login" className="mt-4 inline-block rounded-xl bg-green-700 px-5 py-2 font-semibold text-white">
          লগইন করুন
        </a>
      </div>
    );
  }

  if (role === "student") {
    const m = mySummary;
    const [y, mo] = (m?.month || todayDhaka().slice(0, 7)).split("-");
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="text-2xl font-bold">আমার হাজিরা</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          {MONTHS_BN[Number(mo) - 1]} {bn(y)}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ["কর্মদিবস", m?.workingDays ?? 0],
            ["উপস্থিত", m?.present ?? 0],
            ["অনুপস্থিত", m?.absent ?? 0],
            ["উপস্থিতির হার", !m || (m.present + m.absent === 0) || m.percent === null || m.percent === undefined ? "—" : `${bn(m.percent)}%`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-white p-4 text-center shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
              <div className="text-2xl font-bold text-green-700 dark:text-green-400">{typeof value === "number" ? bn(value) : value}</div>
              <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">{label}</div>
            </div>
          ))}
        </div>
        {m?.perfectAttendance && (
          <div className="mt-6 rounded-2xl bg-gradient-to-r from-green-700 to-emerald-600 p-5 text-center text-white shadow">
            <div className="text-3xl">🏆</div>
            <p className="mt-2 text-lg font-bold">
              অভিনন্দন! তুমি {MONTHS_BN[Number(mo) - 1]} মাসের সব কর্মদিবসে বিদ্যালয়ে উপস্থিত ছিলে।
            </p>
          </div>
        )}
        {(!m || m.present + m.absent === 0) && (
          <p className="mt-6 text-slate-600 dark:text-slate-300">এই মাসে এখনো আপনার হাজিরা নেওয়া হয়নি।</p>
        )}
      </div>
    );
  }

  if (role !== "admin" && role !== "teacher") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-lg font-semibold">এটি Admin ও শিক্ষকবৃন্দের জন্য</p>
      </div>
    );
  }

  const summaryFiltered = summary.filter(
    (r) =>
      (summaryClass === "all" || classLabel(r.className) === summaryClass) &&
      (summarySection === "all" || effectiveSection(r.className, r.section) === summarySection)
  );
  const summarySplit = genderSplit(
    summaryFiltered.flatMap((r) => r.records || []),
    genderById
  );
  const summaryTotals = {
    present: summarySplit.present.total,
    absent: summarySplit.absent.total,
  };
  const summaryTotal = summaryTotals.present + summaryTotals.absent;

  // মাসিক শীটের হিসাব: কর্মদিবস = শুক্র-শনি ও ছুটির তালিকার ছুটি বাদে
  const [my, mmo] = month.split("-");
  const { working: monthlyDates, excluded: excludedDays } = monthWorkingDays(
    Number(my), Number(mmo), todayDhaka()
  );
  // মাসিক শীট: সব শ্রেণি বা নির্দিষ্ট শ্রেণি-শাখা, শ্রেণি-শাখাভিত্তিক দল
  const sheetRecords = monthlyAll.filter(
    (r) =>
      (sheetClass === "all" || classLabel(r.className) === sheetClass) &&
      (sheetSection === "all" ||
        effectiveSection(r.className, r.section) === sheetSection)
  );
  const sheetGroups = (() => {
    const groups = new Map();
    students
      .filter((s) => studentYear(s) === effectiveYear)
      .forEach((s) => {
        const cls = classLabel(s.currentClass);
        const sec = effectiveSection(cls, s.currentSection);
        if (sheetClass !== "all" && cls !== sheetClass) return;
        if (sheetSection !== "all" && sec !== sheetSection) return;
        const key = `${cls}|${sec}`;
        if (!groups.has(key))
          groups.set(key, { className: cls, section: sec, students: [], records: [] });
        groups.get(key).students.push(s);
      });
    sheetRecords.forEach((r) => {
      const cls = classLabel(r.className);
      const sec = effectiveSection(cls, r.section);
      const key = `${cls}|${sec}`;
      if (!groups.has(key))
        groups.set(key, { className: cls, section: sec, students: [], records: [] });
      groups.get(key).records.push(r);
    });
    const classOrder = CLASS_OPTIONS.map((c) => c.value);
    const sectionOrder = ["ক", "খ", "প্রযোজ্য নয়"];
    return [...groups.values()]
      .filter((g) => g.records.length > 0)
      .sort(
        (a, b) =>
          classOrder.indexOf(a.className) - classOrder.indexOf(b.className) ||
          sectionOrder.indexOf(a.section) - sectionOrder.indexOf(b.section)
      )
      .map((g) => ({
        ...g,
        split: genderSplit(g.records.flatMap((r) => r.records || []), genderById),
        rows: g.students
          .slice()
          .sort((a, b) => Number(a.currentRoll || 0) - Number(b.currentRoll || 0))
          .map((s) => {
            const marks = monthlyDates.map((d) => {
              const rec = g.records.find((r) => r.date === d);
              const entry = (rec?.records || []).find(
                (x) => String(x.studentId) === String(s.studentId)
              );
              return entry ? (entry.status === "present" ? "উ" : "অ") : "—";
            });
            const present = marks.filter((x) => x === "উ").length;
            const absent = marks.filter((x) => x === "অ").length;
            const workingDays = monthlyDates.length;
            return { student: s, marks, present, absent, percent: workingDays ? Math.round((present / workingDays) * 100) : null };
          }),
      }));
  })();
  const monthlySummaryFiltered = monthlyAll.filter(
    (r) =>
      (monthlySummaryClass === "all" ||
        classLabel(r.className) === monthlySummaryClass) &&
      (monthlySummarySection === "all" ||
        effectiveSection(r.className, r.section) === monthlySummarySection)
  );
  const monthlyByClassFiltered = monthlyByClass.filter(
    (g) =>
      (monthlySummaryClass === "all" ||
        classLabel(g.className) === monthlySummaryClass) &&
      (monthlySummarySection === "all" ||
        effectiveSection(g.className, g.section) === monthlySummarySection)
  );
  const monthlyAllSplit = genderSplit(
    monthlySummaryFiltered.flatMap((r) => r.records || []),
    genderById
  );
  const monthlyClassSplit = genderSplit(
    sheetRecords.flatMap((r) => r.records || []),
    genderById
  );
  const downloadSheet = async () => {
    try {
      await downloadElementAsPdf(sheetRef.current, {
        filename: `hajira-${month}-${sheetClass === "all" ? "sob-shreni" : sheetClass}-${sheetSection === "all" ? "sob-shakha" : sheetSection}.pdf`,
        orientation: "landscape",
        width: 1123,
      });
    } catch {
      toastError("PDF তৈরি করা যায়নি। প্রিন্ট করে দেখুন।");
    }
  };

  // শিক্ষার্থীর অনুপস্থিতি: মাস বা তারিখের পরিসর
  const absenceBreakdown =
    absenceMode === "month"
      ? monthBreakdown(Number(my), Number(mmo))
      : rangeBreakdown(absenceFrom, absenceTo);
  const autoWorkingDays = absenceBreakdown.workingDays.length;
  const elapsedWorkingDays = absenceBreakdown.workingDays.filter(
    (d) => d <= todayDhaka()
  ).length;
  const effectiveWorkingDays =
    absenceMode === "month" && workingOverride !== null
      ? workingOverride
      : Math.min(autoWorkingDays, elapsedWorkingDays || autoWorkingDays);
  const absenceRows = classStudents.map((st) => {
    let present = 0;
    const absentDates = [];
    absenceRecords.forEach((r) => {
      const entry = (r.records || []).find(
        (x) => String(x.studentId) === String(st.studentId)
      );
      if (!entry) return;
      if (entry.status === "present") present += 1;
      else absentDates.push(r.date);
    });
    absentDates.sort();
    return {
      student: st,
      present,
      absent: absentDates.length,
      absentDates,
      percent: effectiveWorkingDays
        ? Math.round((present / effectiveWorkingDays) * 100)
        : null,
    };
  });
  const absenceFiltered = absenceRows.filter((r) => {
    const q = absenceSearch.trim();
    if (!q) return true;
    return (
      r.student.name.includes(q) ||
      mobileMatchesQuery(r.student.fatherMobile, q) ||
      mobileMatchesQuery(r.student.motherMobile, q) ||
      String(r.student.studentId).includes(normalizeDigits(q).replace(/\D/g, "")) ||
      String(r.student.currentRoll) === normalizeDigits(q).replace(/\D/g, "")
    );
  });
  const selectedAbsence =
    absenceRows.find((r) => String(r.student.studentId) === absenceStudentId) ||
    absenceFiltered[0] ||
    null;

  const tabs = [
    ["take", "হাজিরা নিন"],
    ["summary", "দিনের সারসংক্ষেপ"],
    ["monthly", "মাসিক হাজিরা শীট"],
    ["absence", "শিক্ষার্থীর অনুপস্থিতি"],
    ["subject", "বিষয়ভিত্তিক হাজিরা"],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .attendance-print-area, .attendance-print-area * { visibility: visible !important; }
          .attendance-print-area { position: absolute !important; inset: 0 auto auto 0 !important; width: 100% !important; box-shadow: none !important; }
          @page { size: A4 landscape; margin: 0; }
        }
      `}</style>
      <h1 className="text-2xl font-bold">শিক্ষার্থী হাজিরা</h1>

      <div className="mt-4 flex flex-wrap gap-2 print:hidden">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 font-semibold ${
              tab === key
                ? "bg-green-700 text-white"
                : "bg-white text-slate-700 ring-1 ring-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 print:hidden sm:grid-cols-5">
        {tab !== "monthly" && !(tab === "absence" && absenceMode === "month") ? (
          <div>
            <label className={labelCls}>তারিখ</label>
            <DateInput value={date} onChange={(e) => setDate(e.target.value)} className={`${inputCls} w-full`} />
          </div>
        ) : (
          <>
            <div>
              <label className={labelCls}>মাস</label>
              <select
                className={`${inputCls} w-full`}
                value={mmo}
                onChange={(e) => setMonth(`${my}-${e.target.value}`)}
              >
                {MONTHS_BN.map((name, i) => (
                  <option key={name} value={String(i + 1).padStart(2, "0")}>{name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>বছর</label>
              <select
                className={`${inputCls} w-full`}
                value={my}
                onChange={(e) => setMonth(`${e.target.value}-${mmo}`)}
              >
                {[2026, 2027, 2028, 2029, 2030].map((y) => (
                  <option key={y} value={y}>{bn(y)}</option>
                ))}
              </select>
            </div>
          </>
        )}
        {tab === "summary" ? (
          <>
            <div>
              <label className={labelCls}>শ্রেণি</label>
              <select
                className={`${inputCls} w-full`}
                value={summaryClass}
                onChange={(e) => { setSummaryClass(e.target.value); if (isPrePrimaryClass(e.target.value)) setSummarySection("প্রযোজ্য নয়"); setSummaryPage(1); }}
              >
                <option value="all">সব শ্রেণি</option>
                {CLASS_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>শাখা</label>
              <select
                className={`${inputCls} w-full`}
                value={summarySection}
                onChange={(e) => { setSummarySection(e.target.value); setSummaryPage(1); }}
              >
                <option value="all">সব শাখা</option>
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>{s === "প্রযোজ্য নয়" ? s : `শাখা ${s}`}</option>
                ))}
              </select>
            </div>
          </>
        ) : (
          <>
            <div>
              <label className={labelCls}>শ্রেণি</label>
              <select className={`${inputCls} w-full`} value={className} onChange={(e) => { setClassName(e.target.value); if (e.target.value.startsWith("প্রাক-প্রাথমিক")) setSection("প্রযোজ্য নয়"); }}>
                {CLASS_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>শাখা</label>
              <select className={`${inputCls} w-full`} value={section} onChange={(e) => setSection(e.target.value)}>
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>{s === "প্রযোজ্য নয়" ? s : `শাখা ${s}`}</option>
                ))}
              </select>
            </div>
          </>
        )}
        <div>
          <label className={labelCls}>শিক্ষাবর্ষ</label>
          <select
            className={`${inputCls} w-full`}
            value={effectiveYear}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {[2026, 2027, 2028, 2029, 2030].map((y) => (
              <option key={y} value={y}>{bn(y)}</option>
            ))}
          </select>
        </div>
      </div>

      {tab === "take" && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-semibold">
              {classDisplayLabel(className)}, শাখা {sectionDisplay(section)} — মোট {bn(classStudents.length)} জন,
              উপস্থিত {bn(classStudents.length - absentStudents.length)} জন,
              অনুপস্থিত {bn(absentStudents.length)} জন
            </p>
            <button
              onClick={() => setStatuses({})}
              className="rounded-xl bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-slate-300 dark:bg-slate-800 dark:ring-slate-600"
            >
              সবাই উপস্থিত
            </button>
          </div>
          {dayOffName(date) && (
            <p className="mt-3 rounded-xl bg-amber-100 px-4 py-2 font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
              ⚠️ {formatDobBn(date)} তারিখে ছুটি ({dayOffName(date)})। তবু হাজিরা নিতে চাইলে সংরক্ষণ করা যাবে।
            </p>
          )}
          {savedRecord && (
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              এই দিনের হাজিরা আগে নেওয়া হয়েছে
              {savedRecord.takenByName ? ` (${savedRecord.takenByName})` : ""} — বদলে আবার সংরক্ষণ করা যাবে।
            </p>
          )}
          {!classStudents.length ? (
            <p className="mt-6 text-slate-600 dark:text-slate-300">
              এই শ্রেণি-শাখা ও শিক্ষাবর্ষে শিক্ষার্থী পাওয়া যায়নি।
            </p>
          ) : (
            <>
              <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className="px-4 py-3">রোল</th>
                      <th className="px-4 py-3">নাম</th>
                      <th className="px-4 py-3">আইডি</th>
                      <th className="px-4 py-3">উপস্থিত / অনুপস্থিত</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classStudents.map((s) => {
                      const st = statusOf(s);
                      return (
                        <tr key={s.studentId} className={`border-b border-slate-100 dark:border-slate-700 ${st === "absent" ? "bg-red-50 dark:bg-red-950/40" : ""}`}>
                          <td className="px-4 py-2.5">{bn(s.currentRoll)}</td>
                          <td className="px-4 py-2.5 font-medium">{s.name}</td>
                          <td className="px-4 py-2.5">{bn(s.studentId)}</td>
                          <td className="px-4 py-2.5">
                            <div className="flex gap-2">
                              <button
                                onClick={() => setStatuses((p) => ({ ...p, [String(s.studentId)]: "present" }))}
                                className={`rounded-lg px-3 py-1 text-sm font-semibold ${st === "present" ? "bg-green-700 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"}`}
                              >
                                উপস্থিত
                              </button>
                              <button
                                onClick={() => setStatuses((p) => ({ ...p, [String(s.studentId)]: "absent" }))}
                                className={`rounded-lg px-3 py-1 text-sm font-semibold ${st === "absent" ? "bg-red-600 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"}`}
                              >
                                অনুপস্থিত
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <button
                onClick={save}
                disabled={saving}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-green-700 px-6 py-2.5 font-semibold text-white disabled:opacity-60"
              >
                {saving && <ButtonSpinner />}
                হাজিরা সংরক্ষণ করুন
              </button>
              {savedRecord && (
                <button
                  onClick={() => deleteRecord(savedRecord)}
                  className="ml-3 mt-5 rounded-xl bg-red-600 px-5 py-2.5 font-semibold text-white"
                >
                  🗑️ এই দিনের হাজিরা মুছুন
                </button>
              )}

              {absentStudents.length > 0 && (
                <div className="mt-8">
                  <h2 className="text-lg font-bold">
                    অনুপস্থিত শিক্ষার্থী ({bn(absentStudents.length)} জন) — অভিভাবককে জানান
                  </h2>
                  <div className="mt-3 space-y-2">
                    {paginate(absentStudents, absentPage, absentPageSize).paged.map((s) => {
                      const mobile = guardianMobile(s);
                      const childWord = genderKey(s.gender) === "boy" ? "ছেলে" : genderKey(s.gender) === "girl" ? "মেয়ে" : "সন্তান";
                      const msg = `সম্মানিত অভিভাবক, আপনার ${childWord} ${s.name} আজ ${formatDobBn(date)} তারিখ ${weekdayBn(date)} বিদ্যালয়ে আসেনি। নিয়মিত বিদ্যালয়ে আসা একজন শিক্ষার্থীর জন্য অপরিহার্য। ধন্যবাদান্তে- প্রধান শিক্ষক, ${schoolName}।`;
                      return (
                        <div key={s.studentId} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3 shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                          <div className="min-w-40 flex-1">
                            <div className="font-semibold">{s.name}</div>
                            <div className="text-sm text-slate-600 dark:text-slate-300">
                              রোল {bn(s.currentRoll)} · {mobile ? bn(mobile) : "মোবাইল নম্বর দেওয়া হয়নি"}
                            </div>
                          </div>
                          {mobile && (
                            <>
                              <a href={`tel:+88${mobile}`} className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white">
                                📞 ফোন করুন
                              </a>
                              <a
                                href={`sms:+88${mobile}?&body=${encodeURIComponent(msg)}`}
                                className="rounded-xl bg-amber-500 px-4 py-2 font-semibold text-white"
                              >
                                ✉️ SMS পাঠান
                              </a>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <PaginationControls total={absentStudents.length} shown={paginate(absentStudents, absentPage, absentPageSize).paged.length} page={absentPage} pageSize={absentPageSize} onPageChange={setAbsentPage} onPageSizeChange={setAbsentPageSize} unit="জন" />
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    SMS বাটনে চাপলে আপনার মোবাইলের মেসেজ অ্যাপে লেখা তৈরি হয়ে যাবে, সেখান থেকে পাঠিয়ে দিলেই হবে।
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {tab === "subject" && (
        <div className="mt-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className={labelCls}>পিরিয়ড</label>
              <select className={`${inputCls} w-full`} value={period} onChange={(e) => setPeriod(Number(e.target.value))}>
                {PERIODS.map((n) => (<option key={n} value={n}>{periodLabel(n)}</option>))}
              </select>
            </div>
            <div>
              <label className={labelCls}>বিষয়</label>
              <select className={`${inputCls} w-full`} value={subject} onChange={(e) => setSubject(e.target.value)}>
                {SUBJECTS.map((x) => (<option key={x} value={x}>{x}</option>))}
              </select>
            </div>
            {subject === "অন্যান্য" && (
              <div>
                <label className={labelCls}>বিষয়ের নাম লিখুন *</label>
                <input className={`${inputCls} w-full`} value={customSubject} onChange={(e) => setCustomSubject(e.target.value)} placeholder="যেমন: কম্পিউটার" />
              </div>
            )}
            <div>
              <label className={labelCls}>শিক্ষক</label>
              <p className="rounded-xl bg-slate-100 px-3 py-2 font-semibold dark:bg-slate-800">{subSaved?.takenByName || myName || "—"}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <p className="font-semibold">
              {classDisplayLabel(className)}, শাখা {sectionDisplay(section)} — {periodLabel(period)}
              {effectiveSubject ? ` (${effectiveSubject})` : ""} — মোট {bn(classStudents.length)} জন,
              উপস্থিত {bn(classStudents.length - subAbsent.length)} জন, অনুপস্থিত {bn(subAbsent.length)} জন
            </p>
            <button onClick={() => setSubStatuses({})} className="rounded-xl bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-slate-300 dark:bg-slate-800 dark:ring-slate-600">সবাই উপস্থিত</button>
          </div>
          {subSaved && (
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              এই পিরিয়ডের হাজিরা আগে নেওয়া হয়েছে{subSaved.takenByName ? ` (${subSaved.takenByName})` : ""} — বদলে আবার সংরক্ষণ করা যাবে।
            </p>
          )}
          {!classStudents.length ? (
            <p className="mt-6 text-slate-600 dark:text-slate-300">এই শ্রেণি-শাখা ও শিক্ষাবর্ষে শিক্ষার্থী পাওয়া যায়নি।</p>
          ) : (
            <>
              <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                <table className="w-full text-left">
                  <thead><tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="px-4 py-3">রোল</th><th className="px-4 py-3">নাম</th>
                    <th className="px-4 py-3">আইডি</th><th className="px-4 py-3">উপস্থিত / অনুপস্থিত</th>
                  </tr></thead>
                  <tbody>
                    {classStudents.map((st) => {
                      const stt = subStatusOf(st);
                      return (
                        <tr key={st.studentId} className={`border-b border-slate-100 dark:border-slate-700 ${stt === "absent" ? "bg-red-50 dark:bg-red-950/40" : ""}`}>
                          <td className="px-4 py-2.5">{bn(st.currentRoll)}</td>
                          <td className="px-4 py-2.5 font-medium">{st.name}</td>
                          <td className="px-4 py-2.5">{bn(st.studentId)}</td>
                          <td className="px-4 py-2.5"><div className="flex gap-2">
                            <button onClick={() => setSubStatuses((p) => ({ ...p, [String(st.studentId)]: "present" }))} className={`rounded-lg px-3 py-1 text-sm font-semibold ${stt === "present" ? "bg-green-700 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"}`}>উপস্থিত</button>
                            <button onClick={() => setSubStatuses((p) => ({ ...p, [String(st.studentId)]: "absent" }))} className={`rounded-lg px-3 py-1 text-sm font-semibold ${stt === "absent" ? "bg-red-600 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"}`}>অনুপস্থিত</button>
                          </div></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <button onClick={saveSubject} disabled={subSaving} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-green-700 px-6 py-2.5 font-semibold text-white disabled:opacity-60">
                {subSaving && <ButtonSpinner />} হাজিরা সংরক্ষণ করুন
              </button>
              {subSaved && (
                <button onClick={() => deleteSubject(subSaved)} className="ml-3 mt-5 rounded-xl bg-red-600 px-5 py-2.5 font-semibold text-white">🗑️ এই পিরিয়ডের হাজিরা মুছুন</button>
              )}
              {subAbsent.length > 0 && (
                <div className="mt-8">
                  <h2 className="text-lg font-bold">অনুপস্থিত শিক্ষার্থী ({bn(subAbsent.length)} জন) — অভিভাবককে জানান</h2>
                  <div className="mt-3 space-y-2">
                    {subAbsent.map((st) => {
                      const mobile = guardianMobile(st);
                      const childWord = genderKey(st.gender) === "boy" ? "ছেলে" : genderKey(st.gender) === "girl" ? "মেয়ে" : "সন্তান";
                      const msg = `সম্মানিত অভিভাবক, আপনার ${childWord} ${st.name} আজ ${formatDobBn(date)} তারিখ ${weekdayBn(date)} ${periodLabel(period)}-এর ${effectiveSubject || "বিষয়"} ক্লাসে উপস্থিত ছিল না। নিয়মিত বিদ্যালয়ে আসা একজন শিক্ষার্থীর জন্য অপরিহার্য। ধন্যবাদান্তে- প্রধান শিক্ষক, ${schoolName}।`;
                      return (
                        <div key={st.studentId} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3 shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                          <div className="min-w-40 flex-1">
                            <div className="font-semibold">{st.name}</div>
                            <div className="text-sm text-slate-600 dark:text-slate-300">রোল {bn(st.currentRoll)} · {mobile ? bn(mobile) : "মোবাইল নম্বর দেওয়া হয়নি"}</div>
                          </div>
                          {mobile && (<>
                            <a href={`tel:+88${mobile}`} className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white">📞 ফোন করুন</a>
                            <a href={`sms:+88${mobile}?&body=${encodeURIComponent(msg)}`} className="rounded-xl bg-amber-500 px-4 py-2 font-semibold text-white">✉️ SMS পাঠান</a>
                          </>)}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
          <div className="mt-10">
            <h2 className="text-lg font-bold">{formatDobBn(date)} তারিখের পিরিয়ডভিত্তিক সারসংক্ষেপ</h2>
            {!subDay.length ? (
              <p className="mt-3 text-slate-600 dark:text-slate-300">এই তারিখে এখনো কোনো পিরিয়ডের বিষয়ভিত্তিক হাজিরা নেওয়া হয়নি।</p>
            ) : (
              <div className="mt-3 overflow-x-auto rounded-2xl bg-white shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                <table className="w-full text-left">
                  <thead><tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="px-4 py-3">পিরিয়ড</th><th className="px-4 py-3">বিষয়</th>
                    <th className="px-4 py-3">শ্রেণি-শাখা</th><th className="px-4 py-3">মোট</th>
                    <th className="px-4 py-3">উপস্থিত</th><th className="px-4 py-3">অনুপস্থিত</th>
                    <th className="px-4 py-3">শিক্ষক</th><th className="px-4 py-3">কাজ</th>
                  </tr></thead>
                  <tbody>
                    {subDay.map((r) => (
                      <tr key={r._id} className="border-b border-slate-100 dark:border-slate-700">
                        <td className="px-4 py-2.5">{periodLabel(r.period)}</td>
                        <td className="px-4 py-2.5">{r.subject}</td>
                        <td className="px-4 py-2.5">{classDisplayLabel(r.className)}, শাখা {sectionDisplay(r.section)}</td>
                        <td className="px-4 py-2.5">{bn((r.presentCount || 0) + (r.absentCount || 0))}</td>
                        <td className="px-4 py-2.5">{bn(r.presentCount)}</td>
                        <td className="px-4 py-2.5 font-semibold text-red-600">{bn(r.absentCount)}</td>
                        <td className="px-4 py-2.5">{r.takenByName || "—"}</td>
                        <td className="px-4 py-2.5"><div className="flex gap-2">
                          <button onClick={() => { setClassName(classLabel(r.className)); setSection(r.section); setPeriod(r.period); }} className="rounded-lg bg-green-700 px-3 py-1 text-sm font-semibold text-white">দেখুন</button>
                          <button onClick={() => deleteSubject(r)} className="rounded-lg bg-red-600 px-3 py-1 text-sm font-semibold text-white">🗑️ মুছুন</button>
                        </div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "summary" && (
        <div className="mt-6">
          <h2 className="text-lg font-bold">
            {formatDobBn(date)} তারিখের হাজিরা —{" "}
            {summaryClass === "all" ? "সব শ্রেণি" : classDisplayLabel(summaryClass)}
            {summarySection === "all" ? ", সব শাখা" : `, শাখা ${sectionDisplay(summarySection)}`}
          </h2>
          {!summaryFiltered.length ? (
            <p className="mt-4 text-slate-600 dark:text-slate-300">
              {summary.length
                ? "বেছে নেওয়া শ্রেণি-শাখার হাজিরা এই তারিখে নেওয়া হয়নি।"
                : "এই তারিখে এখনো কোনো শ্রেণির হাজিরা নেওয়া হয়নি।"}
            </p>
          ) : (
            <>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  ["মোট শিক্ষার্থী", summaryTotal, `ছেলে ${bn(summarySplit.present.boy + summarySplit.absent.boy)}, মেয়ে ${bn(summarySplit.present.girl + summarySplit.absent.girl)}`],
                  ["উপস্থিত", summaryTotals.present, `ছেলে ${bn(summarySplit.present.boy)}, মেয়ে ${bn(summarySplit.present.girl)}`],
                  ["অনুপস্থিত", summaryTotals.absent, `ছেলে ${bn(summarySplit.absent.boy)}, মেয়ে ${bn(summarySplit.absent.girl)}`],
                  ["উপস্থিতির হার", summaryTotal ? `${bn(Math.round((summaryTotals.present / summaryTotal) * 100))}%` : "—", ""],
                ].map(([label, value, sub]) => (
                  <div key={label} className="rounded-2xl bg-white p-4 text-center shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                    <div className="text-2xl font-bold text-green-700 dark:text-green-400">{typeof value === "number" ? bn(value) : value}{typeof value === "number" ? " জন" : ""}</div>
                    <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">{label}</div>
                    {sub && <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{sub}</div>}
                  </div>
                ))}
              </div>
              <div className="mt-5 overflow-x-auto rounded-2xl bg-white shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className="px-4 py-3">শ্রেণি</th>
                      <th className="px-4 py-3">শাখা</th>
                      <th className="px-4 py-3">মোট</th>
                      <th className="px-4 py-3">উপস্থিত</th>
                      <th className="px-4 py-3">অনুপস্থিত</th>
                      <th className="px-4 py-3">হার</th>
                      <th className="px-4 py-3">হাজিরা নিয়েছেন</th>
                      <th className="px-4 py-3">মুছুন</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginate(summaryFiltered.slice().sort((a, b) => String(a.className).localeCompare(String(b.className), "bn")), summaryPage, summaryPageSize).paged
                      .map((r) => {
                        const split = genderSplit(r.records || [], genderById);
                        const total = split.present.total + split.absent.total;
                        return (
                          <tr key={r._id} className="border-b border-slate-100 dark:border-slate-700">
                            <td className="px-4 py-2.5">{classDisplayLabel(r.className)}</td>
                            <td className="px-4 py-2.5">{sectionDisplay(r.section)}</td>
                            <td className="px-4 py-2.5">{bn(total)}</td>
                            <td className="px-4 py-2.5">{splitText(split.present)}</td>
                            <td className="px-4 py-2.5 font-semibold text-red-600">{splitText(split.absent)}</td>
                            <td className="px-4 py-2.5">{total ? `${bn(Math.round((split.present.total / total) * 100))}%` : "—"}</td>
                            <td className="px-4 py-2.5">{r.takenByName || "—"}</td>
                            <td className="px-4 py-2.5">
                              <button onClick={() => deleteRecord(r)} className="rounded-lg bg-red-600 px-3 py-1 text-sm font-semibold text-white">
                                🗑️ মুছুন
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
              <PaginationControls total={summaryFiltered.length} shown={paginate(summaryFiltered, summaryPage, summaryPageSize).paged.length} page={summaryPage} pageSize={summaryPageSize} onPageChange={setSummaryPage} onPageSizeChange={setSummaryPageSize} />
            </>
          )}
        </div>
      )}

      {tab === "monthly" && (
        <div className="mt-6">
          <div className="flex flex-wrap gap-3 print:hidden">
            <button onClick={() => window.print()} className="rounded-xl bg-green-700 px-5 py-2 font-semibold text-white">
              🖨️ প্রিন্ট করুন
            </button>
            <button onClick={downloadSheet} className="rounded-xl bg-amber-500 px-5 py-2 font-semibold text-white">
              ⬇️ PDF ডাউনলোড
            </button>
          </div>
          <div className="mt-5 print:hidden">
            <h2 className="text-lg font-bold">
              {MONTHS_BN[Number(mmo) - 1]} {bn(my)} মাসের সারসংক্ষেপ (
              {monthlySummaryClass === "all"
                ? "সব শ্রেণি"
                : classDisplayLabel(monthlySummaryClass)}
              {monthlySummarySection === "all"
                ? ", সব শাখা"
                : `, শাখা ${sectionDisplay(monthlySummarySection)}`}
              )
            </h2>
            <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>সারসংক্ষেপের শ্রেণি</label>
                <select
                  className={`${inputCls} w-full`}
                  value={monthlySummaryClass}
                  onChange={(e) => { setMonthlySummaryClass(e.target.value); if (isPrePrimaryClass(e.target.value)) setMonthlySummarySection("প্রযোজ্য নয়"); }}
                >
                  <option value="all">সব শ্রেণি</option>
                  {CLASS_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>সারসংক্ষেপের শাখা</label>
                <select
                  className={`${inputCls} w-full`}
                  value={monthlySummarySection}
                  onChange={(e) => setMonthlySummarySection(e.target.value)}
                >
                  <option value="all">সব শাখা</option>
                  {SECTIONS.map((s) => (
                    <option key={s} value={s}>{s === "প্রযোজ্য নয়" ? s : `শাখা ${s}`}</option>
                  ))}
                </select>
              </div>
            </div>
            {!monthlySummaryFiltered.length ? (
              <p className="mt-3 text-slate-600 dark:text-slate-300">
                {monthlyAll.length
                  ? "বেছে নেওয়া শ্রেণি-শাখার হাজিরা এই মাসে নেওয়া হয়নি।"
                  : "এই মাসে এখনো কোনো শ্রেণির হাজিরা নেওয়া হয়নি।"}
              </p>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {[
                    ["মোট উপস্থিত (শিক্ষার্থী-দিন)", monthlyAllSplit.present],
                    ["মোট অনুপস্থিত (শিক্ষার্থী-দিন)", monthlyAllSplit.absent],
                  ].map(([label, b]) => (
                    <div key={label} className="rounded-2xl bg-white p-4 text-center shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                      <div className="text-2xl font-bold text-green-700 dark:text-green-400">{bn(b.total)} জন</div>
                      <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">{label}</div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">ছেলে {bn(b.boy)}, মেয়ে {bn(b.girl)}{b.unknown ? `, অন্যান্য ${bn(b.unknown)}` : ""}</div>
                    </div>
                  ))}
                  <div className="rounded-2xl bg-white p-4 text-center shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                    <div className="text-2xl font-bold text-green-700 dark:text-green-400">
                      {monthlyAllSplit.present.total + monthlyAllSplit.absent.total
                        ? `${bn(Math.round((monthlyAllSplit.present.total / (monthlyAllSplit.present.total + monthlyAllSplit.absent.total)) * 100))}%`
                        : "—"}
                    </div>
                    <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      {monthlySummaryClass === "all" ? "সব শ্রেণির" : classDisplayLabel(monthlySummaryClass)} উপস্থিতির হার
                    </div>
                  </div>
                </div>
                <div className="mt-5 overflow-x-auto rounded-2xl bg-white shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-700">
                        <th className="px-4 py-3">শ্রেণি</th>
                        <th className="px-4 py-3">শাখা</th>
                        <th className="px-4 py-3">হাজিরা নেওয়া দিন</th>
                        <th className="px-4 py-3">উপস্থিত (মোট)</th>
                        <th className="px-4 py-3">অনুপস্থিত (মোট)</th>
                        <th className="px-4 py-3">হার</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthlyByClassFiltered.map((g) => {
                        const total = g.split.present.total + g.split.absent.total;
                        return (
                          <tr key={`${g.className}-${g.section}`} className="border-b border-slate-100 dark:border-slate-700">
                            <td className="px-4 py-2.5">{classDisplayLabel(g.className)}</td>
                            <td className="px-4 py-2.5">{sectionDisplay(g.section)}</td>
                            <td className="px-4 py-2.5">{bn(g.days)} দিন</td>
                            <td className="px-4 py-2.5">{splitText(g.split.present)}</td>
                            <td className="px-4 py-2.5 font-semibold text-red-600">{splitText(g.split.absent)}</td>
                            <td className="px-4 py-2.5">{total ? `${bn(Math.round((g.split.present.total / total) * 100))}%` : "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
          <div className="mt-5 print:hidden">
            <h2 className="text-lg font-bold">মাসিক হাজিরা শীট</h2>
            <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>শীটের শ্রেণি</label>
                <select
                  className={`${inputCls} w-full`}
                  value={sheetClass}
                  onChange={(e) => { setSheetClass(e.target.value); if (isPrePrimaryClass(e.target.value)) setSheetSection("প্রযোজ্য নয়"); }}
                >
                  <option value="all">সব শ্রেণি</option>
                  {CLASS_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>শীটের শাখা</label>
                <select
                  className={`${inputCls} w-full`}
                  value={sheetSection}
                  onChange={(e) => setSheetSection(e.target.value)}
                >
                  <option value="all">সব শাখা</option>
                  {SECTIONS.map((s) => (
                    <option key={s} value={s}>{s === "প্রযোজ্য নয়" ? s : `শাখা ${s}`}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div ref={sheetRef} className="attendance-print-area mt-4 rounded-2xl bg-white p-4 text-slate-900 shadow ring-1 ring-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SCHOOL_BANNER} alt="বিদ্যালয়ের ব্যানার" className="mx-auto w-full max-w-3xl bg-white" />
            <h2 className="mt-3 text-center text-lg font-bold">
              মাসিক হাজিরা শীট — {MONTHS_BN[Number(mmo) - 1]} {bn(my)}
            </h2>
            <p className="text-center text-sm">
              {sheetClass === "all" ? "সব শ্রেণি" : classDisplayLabel(sheetClass)}, {sheetSection === "all" ? "সব শাখা" : `শাখা ${sectionDisplay(sheetSection)}`} · শিক্ষাবর্ষ {bn(effectiveYear)} · কর্মদিবস {bn(monthlyDates.length)} দিন (শুক্র-শনি ও ছুটির তালিকার ছুটি বাদে)
            </p>
            {sheetRecords.length > 0 && (
              <p className="text-center text-sm">
                মাসে মোট উপস্থিত {splitText(monthlyClassSplit.present)} · অনুপস্থিত {splitText(monthlyClassSplit.absent)}
              </p>
            )}
            {!sheetGroups.length ? (
              <p className="mt-6 text-center text-slate-600">
                {sheetClass === "all"
                  ? "এই মাসে এখনো কোনো শ্রেণির হাজিরা নেওয়া হয়নি।"
                  : "এই মাসে এই শ্রেণি-শাখার হাজিরা এখনো নেওয়া হয়নি।"}
              </p>
            ) : (
              sheetGroups.map((g, gi) => (
                <div key={`${g.className}-${g.section}`} className={gi > 0 ? "mt-8 print:break-before-page" : "mt-4"}>
                  <h3 className="text-center font-bold">
                    {classDisplayLabel(g.className)}, শাখা {sectionDisplay(g.section)} — মোট {bn(g.rows.length)} জন
                  </h3>
                  <p className="text-center text-sm">
                    মাসে মোট উপস্থিত {splitText(g.split.present)} · অনুপস্থিত {splitText(g.split.absent)}
                  </p>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full border-collapse text-center text-sm">
                      <thead>
                        <tr>
                          <th className="border border-slate-400 px-2 py-1.5">রোল</th>
                          <th className="border border-slate-400 px-2 py-1.5 text-left">নাম</th>
                          {monthlyDates.map((d) => (
                            <th key={d} className="border border-slate-400 px-1 py-1.5">{bn(Number(d.slice(8, 10)))}</th>
                          ))}
                          <th className="border border-slate-400 px-2 py-1.5">উপস্থিত</th>
                          <th className="border border-slate-400 px-2 py-1.5">অনুপস্থিত</th>
                          <th className="border border-slate-400 px-2 py-1.5">শতকরা</th>
                        </tr>
                      </thead>
                      <tbody>
                        {g.rows.map(({ student: s, marks, present, absent, percent }) => (
                          <tr key={s.studentId}>
                            <td className="border border-slate-400 px-2 py-1">{bn(s.currentRoll)}</td>
                            <td className="whitespace-nowrap border border-slate-400 px-2 py-1 text-left">{s.name}</td>
                            {marks.map((mark, i) => (
                              <td key={i} className={`border border-slate-400 px-1 py-1 ${mark === "অ" ? "font-bold text-red-600" : ""}`}>
                                {mark}
                              </td>
                            ))}
                            <td className="border border-slate-400 px-2 py-1 font-semibold">{bn(present)}</td>
                            <td className="border border-slate-400 px-2 py-1 font-semibold text-red-600">{bn(absent)}</td>
                            <td className="border border-slate-400 px-2 py-1">{percent === null ? "—" : `${bn(percent)}%`}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))
            )}
            <p className="mt-2 text-xs text-slate-600">উ = উপস্থিত, অ = অনুপস্থিত। শতকরা হার = উপস্থিত ÷ কর্মদিবস। বাদ যাওয়া ছুটি: {excludedDays.map((e) => `${bn(Number(e.date.slice(8, 10)))} তারিখ (${e.name})`).join(", ") || "নেই"}।</p>
          </div>
        </div>
      )}
      {tab === "absence" && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {[["month", "মাস অনুযায়ী"], ["range", "তারিখ থেকে তারিখ"]].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setAbsenceMode(key)}
                className={`rounded-xl px-4 py-2 font-semibold ${absenceMode === key ? "bg-green-700 text-white" : "bg-white text-slate-700 ring-1 ring-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-600"}`}
              >
                {label}
              </button>
            ))}
            {absenceMode === "range" && (
              <>
                <div>
                  <label className={labelCls}>শুরুর তারিখ</label>
                  <DateInput value={absenceFrom} onChange={(e) => setAbsenceFrom(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>শেষ তারিখ</label>
                  <DateInput value={absenceTo} onChange={(e) => setAbsenceTo(e.target.value)} className={inputCls} />
                </div>
              </>
            )}
            <div className="min-w-52 flex-1">
              <label className={labelCls}>শিক্ষার্থী খুঁজুন (নাম / আইডি / রোল / অভিভাবকের মোবাইল)</label>
              <input
                className={`${inputCls} w-full`}
                value={absenceSearch}
                onChange={(e) => setAbsenceSearch(e.target.value)}
                placeholder="যেমন: নাম, ২৬১ বা মোবাইল নম্বর"
              />
            </div>
          </div>

          <h2 className="mt-5 text-lg font-bold">
            {absenceMode === "month"
              ? `${MONTHS_BN[Number(mmo) - 1]} ${bn(my)}`
              : `${formatDobBn(absenceFrom)} থেকে ${formatDobBn(absenceTo)}`}
            {" "}— {classDisplayLabel(className)}, শাখা {sectionDisplay(section)}
          </h2>

          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
            {[
              ["মোট দিন", absenceBreakdown.totalDays],
              ["শুক্র ও শনিবার", absenceBreakdown.weeklyHolidays.length],
              ["ছুটির তালিকার ছুটি", absenceBreakdown.listHolidays.length],
              ["কর্মদিবস (অটো)", autoWorkingDays],
              ["কর্মদিবস (হিসাবে ধরা)", effectiveWorkingDays],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-white p-4 text-center shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                <div className="text-2xl font-bold text-green-700 dark:text-green-400">{bn(value)} দিন</div>
                <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">{label}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            কর্মদিবস = মোট দিন − শুক্র ও শনিবার − ছুটির তালিকার ছুটি (শুক্র-শনিতে ছুটি পড়লে দ্বৈত গণনা হয় না)।
            {elapsedWorkingDays < autoWorkingDays
              ? ` চলতি সময়ে আজ পর্যন্ত কর্মদিবস ${bn(elapsedWorkingDays)} দিন, শতকরা হার সেই অনুযায়ী।`
              : ""}
          </p>
          {absenceBreakdown.listHolidays.length > 0 && (
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              ছুটির তালিকার ছুটি: {absenceBreakdown.listHolidays.map((h) => `${formatDobBn(h.date)} (${h.name})`).join(", ")}
            </p>
          )}

          {absenceMode === "month" && (
            <div className="mt-4 flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700 print:hidden">
              <div>
                <label className={labelCls}>কর্মদিবসের সংখ্যা নিজে বসান (ঐচ্ছিক)</label>
                <input
                  className={`${inputCls} w-40`}
                  value={workingInput}
                  onChange={(e) => setWorkingInput(normalizeDigits(e.target.value).replace(/\D/g, "").slice(0, 2))}
                  placeholder={`অটো: ${bn(autoWorkingDays)}`}
                  inputMode="numeric"
                />
              </div>
              <button onClick={() => saveWorkingOverride(false)} disabled={workingSaving || !workingInput} className="inline-flex items-center gap-2 rounded-xl bg-green-700 px-5 py-2 font-semibold text-white disabled:opacity-60">
                {workingSaving && <ButtonSpinner />} সংরক্ষণ করুন
              </button>
              {workingOverride !== null && (
                <button onClick={() => saveWorkingOverride(true)} disabled={workingSaving} className="rounded-xl bg-white px-4 py-2 font-semibold ring-1 ring-slate-300 dark:bg-slate-800 dark:ring-slate-600">
                  অটো হিসাবে ফিরুন
                </button>
              )}
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {workingOverride !== null
                  ? `এই মাসে কর্মদিবস ${bn(workingOverride)} দিন বসানো আছে।`
                  : "খালি রাখলে অটো হিসাব চলবে। বসালে এই মাসের জন্য সংরক্ষিত থাকবে।"}
              </p>
            </div>
          )}

          {!classStudents.length ? (
            <p className="mt-6 text-slate-600 dark:text-slate-300">এই শ্রেণি-শাখা ও শিক্ষাবর্ষে শিক্ষার্থী পাওয়া যায়নি।</p>
          ) : (
            <>
              <div className="mt-5 overflow-x-auto rounded-2xl bg-white shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className="px-4 py-3">রোল</th>
                      <th className="px-4 py-3">নাম</th>
                      <th className="px-4 py-3">উপস্থিত (দিন)</th>
                      <th className="px-4 py-3">অনুপস্থিত (দিন)</th>
                      <th className="px-4 py-3">উপস্থিতির হার</th>
                    </tr>
                  </thead>
                  <tbody>
                    {absenceFiltered.map((r) => (
                      <tr
                        key={r.student.studentId}
                        onClick={() => setAbsenceStudentId(String(r.student.studentId))}
                        className={`cursor-pointer border-b border-slate-100 dark:border-slate-700 ${selectedAbsence && String(selectedAbsence.student.studentId) === String(r.student.studentId) ? "bg-green-50 dark:bg-green-950/40" : ""}`}
                      >
                        <td className="px-4 py-2.5">{bn(r.student.currentRoll)}</td>
                        <td className="px-4 py-2.5 font-medium">
                          {r.student.name}
                          {r.absent === 0 && effectiveWorkingDays > 0 && r.present >= effectiveWorkingDays && (
                            <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-800 dark:bg-green-950 dark:text-green-300">🏆 সব দিন উপস্থিত</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">{bn(r.present)}</td>
                        <td className="px-4 py-2.5 font-semibold text-red-600">{bn(r.absent)}</td>
                        <td className="px-4 py-2.5">{r.percent === null ? "—" : `${bn(r.percent)}%`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!absenceRecords.length && (
                <p className="mt-3 text-slate-600 dark:text-slate-300">এই সময়ে এই শ্রেণি-শাখার হাজিরা এখনো নেওয়া হয়নি।</p>
              )}
              {selectedAbsence && (
                <div className="mt-5 rounded-2xl bg-white p-4 shadow ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                  <h3 className="text-lg font-bold">
                    {selectedAbsence.student.name} (রোল {bn(selectedAbsence.student.currentRoll)}, আইডি {bn(selectedAbsence.student.studentId)})
                  </h3>
                  <p className="mt-1 text-slate-700 dark:text-slate-200">
                    উপস্থিত {bn(selectedAbsence.present)} দিন · অনুপস্থিত {bn(selectedAbsence.absent)} দিন · কর্মদিবস {bn(effectiveWorkingDays)} দিন · উপস্থিতির হার {selectedAbsence.percent === null ? "—" : `${bn(selectedAbsence.percent)}%`}
                  </p>
                  {selectedAbsence.absent === 0 && effectiveWorkingDays > 0 && selectedAbsence.present >= effectiveWorkingDays && (
                    <p className="mt-3 rounded-xl bg-green-50 px-4 py-3 font-bold text-green-800 ring-1 ring-green-200 dark:bg-green-950/40 dark:text-green-300 dark:ring-green-800">
                      🏆 অভিনন্দন! {selectedAbsence.student.name} {absenceMode === "month" ? `${MONTHS_BN[Number(mmo) - 1]} মাসের` : "এই সময়ের"} সব কর্মদিবসে বিদ্যালয়ে উপস্থিত ছিল।
                    </p>
                  )}
                  {selectedAbsence.absentDates.length ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {selectedAbsence.absentDates.map((d) => (
                        <span key={d} className="rounded-xl bg-red-50 px-3 py-1.5 font-semibold text-red-700 ring-1 ring-red-200 dark:bg-red-950/40 dark:text-red-300 dark:ring-red-800">
                          {formatDobBn(d)} ({weekdayBn(d)})
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 font-semibold text-green-700 dark:text-green-400">এই সময়ে কোনো দিন অনুপস্থিত নেই।</p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
