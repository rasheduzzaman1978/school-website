"use client";

// শিশু জরিপ: ক্যাচমেন্ট এলাকার শিশুদের তথ্য এন্ট্রি, তালিকা, পরিসংখ্যান,
// ভর্তি হয়নি এমন শিশুদের ফোন/SMS, শিক্ষার্থী তথ্যে পাঠানো, আর
// শ্রেণিভিত্তিক বয়সের হিসাব। শুধু Admin/শিক্ষক (লগইন আবশ্যক)।

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DateInput from "@/components/DateInput";
import PaginationControls, { paginate } from "@/components/PaginationControls";
import { PageLoader, ButtonSpinner } from "@/components/Loader";
import { toastSuccess, toastError } from "@/lib/toast";
import { useCurrentAcademicYear } from "@/lib/useCurrentAcademicYear";
import {
  CLASS_OPTIONS,
  CLASSES,
  classDisplayLabel,
  classLabel,
  isPrePrimaryClass,
  normalizeGender,
} from "@/lib/classes";
import { toBengaliDigits, normalizeDigits } from "@/lib/studentId";
import { formatDobBn, toIsoDate } from "@/lib/bengaliDateWords";
import { mobileError, normalizeMobile } from "@/lib/mobile";
import { SCHOOL_BANNER } from "@/lib/schoolBanner";
import { downloadElementAsPdf } from "@/lib/downloadPdf";
import { permissionMessage } from "@/lib/roles";

const bn = (v) => toBengaliDigits(v ?? "");
const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-green-600 dark:border-slate-600 dark:bg-slate-800 dark:text-white";
const labelCls =
  "mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200";
const btnCls =
  "rounded-xl bg-green-700 px-4 py-2 font-bold text-white disabled:opacity-50";
const ghostCls =
  "rounded-xl bg-white px-4 py-2 font-bold text-slate-700 ring-1 ring-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-600";

// ১ জানুয়ারি (শিক্ষাবর্ষের শুরু) অনুযায়ী পূর্ণ বয়স
function ageOnJan1(dateOfBirth, year) {
  if (!dateOfBirth) return null;
  const dob = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return null;
  const ref = new Date(year, 0, 1);
  let age = ref.getFullYear() - dob.getFullYear();
  if (
    ref.getMonth() < dob.getMonth() ||
    (ref.getMonth() === dob.getMonth() && ref.getDate() < dob.getDate())
  )
    age -= 1;
  return age;
}
const childAge = (c, year) =>
  c.dateOfBirth ? ageOnJan1(c.dateOfBirth, year) : c.ageYears ?? null;

// বয়স অনুযায়ী ভর্তিযোগ্য শ্রেণি
function eligibleClass(age) {
  if (age == null) return "—";
  if (age < 4) return "এখনো ছোট";
  if (age === 4) return "প্রাক-প্রাথমিক ৪+";
  if (age === 5) return "প্রাক-প্রাথমিক ৫+";
  if (age >= 6 && age <= 10) return CLASSES[age - 4];
  return "বয়স বেশি";
}
const ageText = (c, year) => {
  const age = childAge(c, year);
  return age == null ? "—" : `${bn(age)} বছর`;
};
const genderText = (g) =>
  g === "ছেলে" ? "ছাত্র" : g === "মেয়ে" ? "ছাত্রী" : "—";

const VILLAGES = [
  "পারকুল",
  "কামালপুর",
  "সেনগাঁতী",
  "ভাগলগাছি",
  "ফরিদপুর",
  "হাটএকান্নপুর",
  "চকরহিম",
  "কোনাগাঁতী",
  "খোশালপুর",
  "কালাশিংবাড়ি",
];

const emptyForm = (year) => ({
  name: "",
  gender: "",
  dateOfBirth: "",
  ageYears: "",
  fatherName: "",
  motherName: "",
  guardianMobile: "",
  village: "",
  villageChoice: "",
  remarks: "",
  surveyYear: String(year),
  enrolled: false,
  enrolledClass: "",
});

export default function ChildSurveyPage() {
  const currentYear = useCurrentAcademicYear();
  const [role, setRole] = useState(undefined);
  const [items, setItems] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("list");
  const [surveyYear, setSurveyYear] = useState("");
  const [search, setSearch] = useState("");
  const [filterVillage, setFilterVillage] = useState("");
  const [filterAge, setFilterAge] = useState("");
  const [filterEnrolled, setFilterEnrolled] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState("10");
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [converting, setConverting] = useState(null);
  const [convertForm, setConvertForm] = useState({
    currentClass: "প্রাক-প্রাথমিক ৫+",
    currentSection: "প্রযোজ্য নয়",
    currentRoll: "",
  });
  const [printMode, setPrintMode] = useState("list");
  const printRef = useRef(null);
  const fileRef = useRef(null);

  const year = Number(surveyYear) || currentYear;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const me = await fetch("/api/me", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
      setRole(me?.role || null);
      if (!["admin", "teacher"].includes(me?.role)) return;
      const [survey, studentData] = await Promise.all([
        fetch("/api/child-survey", { cache: "no-store" }).then((r) =>
          r.json()
        ),
        fetch("/api/student-info", { cache: "no-store" })
          .then((r) => r.json())
          .catch(() => null),
      ]);
      setItems(survey?.items || []);
      const list = Array.isArray(studentData)
        ? studentData
        : studentData?.students || studentData?.data || [];
      setStudents(list);
    } catch {
      toastError("তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!surveyYear && currentYear) setSurveyYear(String(currentYear));
  }, [currentYear, surveyYear]);

  const yearItems = useMemo(
    () => items.filter((c) => Number(c.surveyYear) === year),
    [items, year]
  );
  const villages = useMemo(
    () => [
      ...VILLAGES,
      ...[...new Set(yearItems.map((c) => c.village).filter(Boolean))]
        .filter((v) => !VILLAGES.includes(v))
        .sort(),
    ],
    [yearItems]
  );
  const filtered = useMemo(
    () =>
      yearItems.filter((c) => {
        if (filterVillage && c.village !== filterVillage) return false;
        if (filterAge !== "" && childAge(c, year) !== Number(filterAge))
          return false;
        if (filterEnrolled === "yes" && !c.enrolled) return false;
        if (filterEnrolled === "no" && c.enrolled) return false;
        const q = search.trim();
        if (
          q &&
          !`${c.name} ${c.fatherName} ${c.motherName} ${c.village} ${c.guardianMobile}`.includes(
            q
          )
        )
          return false;
        return true;
      }),
    [yearItems, filterVillage, filterAge, filterEnrolled, search, year]
  );
  const { paged, safePage } = paginate(filtered, page, pageSize);
  const notEnrolled = useMemo(
    () => yearItems.filter((c) => !c.enrolled),
    [yearItems]
  );

  // গ্রামভিত্তিক ও বয়সভিত্তিক পরিসংখ্যান
  const villageStats = useMemo(() => {
    const map = new Map();
    yearItems.forEach((c) => {
      const v = c.village || "গ্রাম দেওয়া হয়নি";
      const row = map.get(v) || { village: v, total: 0, boy: 0, girl: 0, enrolled: 0, notEnrolled: 0 };
      row.total += 1;
      if (c.gender === "ছেলে") row.boy += 1;
      if (c.gender === "মেয়ে") row.girl += 1;
      if (c.enrolled) row.enrolled += 1;
      else row.notEnrolled += 1;
      map.set(v, row);
    });
    return [...map.values()].sort((a, b) => b.total - a.total);
  }, [yearItems]);

  const eligibleStats = useMemo(() => {
    const order = [
      "এখনো ছোট",
      "প্রাক-প্রাথমিক ৪+",
      "প্রাক-প্রাথমিক ৫+",
      ...CLASSES.slice(2),
      "বয়স বেশি",
    ];
    return order
      .map((cls) => {
        const rows = yearItems.filter(
          (c) => eligibleClass(childAge(c, year)) === cls
        );
        return {
          cls,
          total: rows.length,
          boy: rows.filter((c) => c.gender === "ছেলে").length,
          girl: rows.filter((c) => c.gender === "মেয়ে").length,
          notEnrolled: rows.filter((c) => !c.enrolled).length,
        };
      })
      .filter((r) => r.total > 0);
  }, [yearItems, year]);

  // শ্রেণিভিত্তিক বয়সের হিসাব (শিক্ষার্থী তথ্যের জন্মতারিখ থেকে)
  const ageByClass = useMemo(() => {
    const ages = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
    const current = students.filter(
      (s) =>
        Number(s.academicYear ?? currentYear) === currentYear &&
        ["active", "promoted", "repeat", "অধ্যয়নরত", "শ্রেণি প্রোমোশন", "পুনরাবৃত্তি", ""].includes(
          String(s.status || "")
        )
    );
    const rows = CLASSES.map((cls) => {
      const inClass = current.filter(
        (s) => classLabel(s.currentClass) === cls
      );
      const cells = ages.map((age) => {
        const rowsAge = inClass.filter(
          (s) => ageOnJan1(s.dateOfBirth, currentYear) === age
        );
        return {
          age,
          boy: rowsAge.filter((s) => normalizeGender(s.gender) === "ছেলে").length,
          girl: rowsAge.filter((s) => normalizeGender(s.gender) === "মেয়ে").length,
          total: rowsAge.length,
        };
      });
      return {
        cls,
        cells,
        total: inClass.length,
        withDob: inClass.filter((s) => s.dateOfBirth).length,
        boy: inClass.filter((s) => normalizeGender(s.gender) === "ছেলে").length,
        girl: inClass.filter((s) => normalizeGender(s.gender) === "মেয়ে").length,
      };
    });
    return { ages, rows };
  }, [students, currentYear]);

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toastError("শিশুর নাম দিন।");
    if (!form.gender) return toastError("ছেলে না মেয়ে বেছে নিন।");
    if (form.dateOfBirth && !toIsoDate(form.dateOfBirth))
      return toastError("জন্ম তারিখ সঠিকভাবে লিখুন (যেমন: ১২-০৬-২০২১)।");
    if (!form.dateOfBirth && !String(form.ageYears).trim())
      return toastError("জন্ম তারিখ অথবা বয়স দিন।");
    const mErr = mobileError(form.guardianMobile);
    if (mErr) return toastError(mErr);
    setSaving(true);
    try {
      const { villageChoice, ...formData } = form;
      const payload = {
        ...formData,
        village:
          villageChoice === "অন্যান্য"
            ? form.village.trim()
            : villageChoice || "",
        dateOfBirth: toIsoDate(form.dateOfBirth) || "",
        guardianMobile: normalizeMobile(form.guardianMobile),
        surveyYear: Number(normalizeDigits(form.surveyYear)) || year,
        ...(editing ? { id: editing._id } : {}),
      };
      const res = await fetch("/api/child-survey", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success)
        return toastError(data?.message || "সংরক্ষণ করা যায়নি।");
      toastSuccess(
        editing
          ? `“${form.name}”-এর তথ্য হালনাগাদ করা হয়েছে।`
          : `“${form.name}”-এর তথ্য যোগ করা হয়েছে।`
      );
      setForm(null);
      setEditing(null);
      await load();
    } catch {
      toastError("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি।");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`“${c.name}”-এর জরিপ তথ্য মুছে ফেলবেন?`)) return;
    const res = await fetch(
      `/api/child-survey?id=${encodeURIComponent(c._id)}`,
      { method: "DELETE" }
    );
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success)
      return toastError(data?.message || "মোছা যায়নি।");
    toastSuccess("তথ্য মুছে ফেলা হয়েছে।");
    await load();
  };

  const convert = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/child-survey/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: converting._id,
          ...convertForm,
          academicYear: currentYear,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success)
        return toastError(data?.message || "শিক্ষার্থী তথ্যে পাঠানো যায়নি।");
      toastSuccess(
        data.studentId
          ? `শিক্ষার্থী তথ্যে পাঠানো হয়েছে। আইডি: ${bn(data.studentId)}`
          : "শিক্ষার্থী তথ্যে পাঠানো হয়েছে।"
      );
      setConverting(null);
      await load();
    } catch {
      toastError("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি।");
    } finally {
      setSaving(false);
    }
  };

  const exportExcel = async () => {
    const XLSX = await import("xlsx");
    const rows = filtered.map((c, i) => ({
      ক্রমিক: i + 1,
      নাম: c.name,
      লিঙ্গ: genderText(c.gender),
      "জন্ম তারিখ": c.dateOfBirth ? formatDobBn(c.dateOfBirth) : "",
      বয়স: childAge(c, year) ?? "",
      "ভর্তিযোগ্য শ্রেণি": classDisplayLabel(eligibleClass(childAge(c, year))),
      "পিতার নাম": c.fatherName || "",
      "মাতার নাম": c.motherName || "",
      "অভিভাবকের মোবাইল": c.guardianMobile || "",
      গ্রাম: c.village || "",
      "জরিপের বছর": c.surveyYear,
      ভর্তি: c.enrolled ? "ভর্তি হয়েছে" : "ভর্তি হয়নি",
      "ভর্তির শ্রেণি": c.enrolledClass
        ? classDisplayLabel(c.enrolledClass)
        : "",
      মন্তব্য: c.remarks || "",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "শিশু জরিপ");
    XLSX.writeFile(wb, `শিশু-জরিপ-${year}.xlsx`);
  };

  const importExcel = async (file) => {
    try {
      const XLSX = await import("xlsx");
      const wb = XLSX.read(await file.arrayBuffer());
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
      const pick = (row, keys) => {
        for (const k of keys) if (row[k] !== undefined && row[k] !== "") return row[k];
        return "";
      };
      const itemsIn = rows.map((row) => {
        const dobRaw = String(
          pick(row, ["জন্ম তারিখ", "জন্মতারিখ", "dateOfBirth", "DOB"])
        ).trim();
        return {
          name: String(pick(row, ["নাম", "শিশুর নাম", "name"])).trim(),
          gender: String(pick(row, ["লিঙ্গ", "gender"])).trim(),
          dateOfBirth: toIsoDate(dobRaw) || dobRaw,
          ageYears: pick(row, ["বয়স", "ageYears", "age"]),
          fatherName: String(pick(row, ["পিতার নাম", "fatherName"])).trim(),
          motherName: String(pick(row, ["মাতার নাম", "motherName"])).trim(),
          guardianMobile: String(
            pick(row, ["অভিভাবকের মোবাইল", "মোবাইল", "guardianMobile"])
          ).trim(),
          village: String(pick(row, ["গ্রাম", "village"])).trim(),
          remarks: String(pick(row, ["মন্তব্য", "remarks"])).trim(),
          surveyYear:
            Number(normalizeDigits(pick(row, ["জরিপের বছর", "surveyYear"]))) ||
            year,
          enrolled: String(pick(row, ["ভর্তি", "enrolled"])).trim(),
          enrolledClass: String(
            pick(row, ["ভর্তির শ্রেণি", "enrolledClass"])
          ).trim(),
        };
      });
      const res = await fetch("/api/child-survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: itemsIn }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success)
        return toastError(data?.message || "আমদানি করা যায়নি।");
      toastSuccess(
        `${bn(data.inserted)} জন শিশুর তথ্য আমদানি করা হয়েছে।${
          data.errors?.length ? ` কিছু সারিতে সমস্যা: ${data.errors[0]}` : ""
        }`
      );
      await load();
    } catch {
      toastError("ফাইলটি পড়া যায়নি। Excel/CSV ফাইল দিন।");
    }
  };

  const doPrint = (mode) => {
    setPrintMode(mode);
    setTimeout(() => window.print(), 150);
  };
  const doPdf = async (mode) => {
    setPrintMode(mode);
    setTimeout(async () => {
      try {
        await downloadElementAsPdf(printRef.current, {
          filename: mode === "age" ? "শ্রেণিভিত্তিক-বয়স.pdf" : "শিশু-জরিপ.pdf",
          orientation: "landscape",
          width: 1123,
        });
      } catch {
        toastError("PDF তৈরি করা যায়নি। প্রিন্ট করে PDF সংরক্ষণ করুন।");
      }
    }, 150);
  };

  if (loading && role === undefined) return <PageLoader />;
  if (!["admin", "teacher"].includes(role)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl bg-white p-8 shadow dark:bg-slate-800">
          <p className="text-4xl">🔒</p>
          <h1 className="mt-3 text-xl font-bold">শিশু জরিপ</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            {permissionMessage(role, ["admin", "teacher"])}
          </p>
          {!role && (
            <a href="/login" className={`${btnCls} mt-5 inline-block`}>
              লগইন করুন
            </a>
          )}
        </div>
      </div>
    );
  }

  const tabs = [
    ["list", "জরিপ তালিকা"],
    ["stats", "পরিসংখ্যান"],
    ["notEnrolled", `ভর্তি হয়নি (${bn(notEnrolled.length)})`],
    ["ageByClass", "শ্রেণিভিত্তিক বয়স"],
  ];
  const years = Array.from(
    new Set([currentYear - 1, currentYear, currentYear + 1, ...items.map((c) => Number(c.surveyYear))])
  ).sort();

  const smsText = (c) =>
    `সম্মানিত অভিভাবক, আপনার ${c.gender === "মেয়ে" ? "মেয়ে" : "ছেলে"} ${c.name} বিদ্যালয়ে ভর্তির উপযোগী। অনুগ্রহ করে গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ে যোগাযোগ করে ভর্তি সম্পন্ন করুন। ধন্যবাদান্তে- প্রধান শিক্ষক, গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়।`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .child-survey-print, .child-survey-print * { visibility: visible !important; }
          .child-survey-print { position: absolute !important; inset: 0 auto auto 0 !important; width: 100% !important; }
          @page { size: A4 landscape; margin: 0; }
        }
      `}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="text-2xl font-bold">শিশু জরিপ</h1>
        <div className="flex flex-wrap gap-2">
          <button className={btnCls} onClick={() => { setEditing(null); setForm(emptyForm(year)); }}>
            ➕ নতুন শিশু যোগ করুন
          </button>
          <button className={ghostCls} onClick={() => fileRef.current?.click()}>
            Excel আমদানি
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) importExcel(e.target.files[0]);
              e.target.value = "";
            }}
          />
          <button className={ghostCls} onClick={exportExcel}>Excel রপ্তানি</button>
          <button className={ghostCls} onClick={() => doPrint(tab === "ageByClass" ? "age" : "list")}>🖨️ প্রিন্ট</button>
          <button className={ghostCls} onClick={() => doPdf(tab === "ageByClass" ? "age" : "list")}>PDF ডাউনলোড</button>
        </div>
      </div>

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

      <div className="mt-5 grid grid-cols-2 gap-3 print:hidden md:grid-cols-5">
        <div>
          <label className={labelCls}>জরিপের বছর</label>
          <select className={inputCls} value={surveyYear} onChange={(e) => { setSurveyYear(e.target.value); setPage(1); }}>
            {years.map((y) => (
              <option key={y} value={y}>{bn(y)}</option>
            ))}
          </select>
        </div>
        <div className="col-span-2 md:col-span-1">
          <label className={labelCls}>খুঁজুন</label>
          <input className={inputCls} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="নাম / পিতা / গ্রাম / মোবাইল" />
        </div>
        <div>
          <label className={labelCls}>গ্রাম</label>
          <select className={inputCls} value={filterVillage} onChange={(e) => { setFilterVillage(e.target.value); setPage(1); }}>
            <option value="">সব গ্রাম</option>
            {villages.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>বয়স (১ জানুয়ারি)</label>
          <select className={inputCls} value={filterAge} onChange={(e) => { setFilterAge(e.target.value); setPage(1); }}>
            <option value="">সব বয়স</option>
            {[3, 4, 5, 6, 7, 8, 9, 10, 11].map((a) => (
              <option key={a} value={a}>{bn(a)} বছর</option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>ভর্তির অবস্থা</label>
          <select className={inputCls} value={filterEnrolled} onChange={(e) => { setFilterEnrolled(e.target.value); setPage(1); }}>
            <option value="">সব</option>
            <option value="yes">ভর্তি হয়েছে</option>
            <option value="no">ভর্তি হয়নি</option>
          </select>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 print:hidden sm:grid-cols-4">
        {[
          ["মোট শিশু", yearItems.length],
          ["ছাত্র", yearItems.filter((c) => c.gender === "ছেলে").length],
          ["ছাত্রী", yearItems.filter((c) => c.gender === "মেয়ে").length],
          ["ভর্তি হয়নি", notEnrolled.length],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-white p-4 text-center shadow dark:bg-slate-800">
            <p className="text-2xl font-extrabold text-green-700 dark:text-green-400">{bn(value)}</p>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{label}</p>
          </div>
        ))}
      </div>

      {tab === "list" && (
        <div className="mt-5 print:hidden">
          <div className="overflow-x-auto rounded-2xl bg-white shadow dark:bg-slate-800">
            <table className="w-full min-w-[980px] text-sm">
              <thead>
                <tr className="bg-green-700 text-left text-white">
                  {["ক্রমিক", "নাম", "লিঙ্গ", "জন্ম তারিখ", "বয়স", "ভর্তিযোগ্য শ্রেণি", "পিতা", "মাতা", "মোবাইল", "গ্রাম", "ভর্তি", "কাজ"].map((h) => (
                    <th key={h} className="px-3 py-2.5">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paged.map((c, i) => (
                  <tr key={c._id} className="border-t border-slate-200 dark:border-slate-700">
                    <td className="px-3 py-2">{bn((safePage - 1) * (pageSize === "all" ? filtered.length : Number(pageSize)) + i + 1)}</td>
                    <td className="px-3 py-2 font-semibold">{c.name}</td>
                    <td className="px-3 py-2">{genderText(c.gender)}</td>
                    <td className="px-3 py-2">{c.dateOfBirth ? formatDobBn(c.dateOfBirth) : "—"}</td>
                    <td className="px-3 py-2">{ageText(c, year)}</td>
                    <td className="px-3 py-2">{classDisplayLabel(eligibleClass(childAge(c, year)))}</td>
                    <td className="px-3 py-2">{c.fatherName || "—"}</td>
                    <td className="px-3 py-2">{c.motherName || "—"}</td>
                    <td className="px-3 py-2">{c.guardianMobile ? bn(c.guardianMobile) : "—"}</td>
                    <td className="px-3 py-2">{c.village || "—"}</td>
                    <td className="px-3 py-2">
                      {c.enrolled ? (
                        <span className="rounded-full bg-green-100 px-2 py-0.5 font-semibold text-green-800">
                          ভর্তি হয়েছে{c.enrolledClass ? ` (${classDisplayLabel(c.enrolledClass)})` : ""}
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">ভর্তি হয়নি</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1.5">
                        <button className="rounded-lg bg-blue-600 px-2.5 py-1 font-semibold text-white" onClick={() => { setEditing(c); setForm({ ...emptyForm(year), ...c, surveyYear: String(c.surveyYear), ageYears: c.ageYears ?? "", villageChoice: !c.village ? "" : VILLAGES.includes(c.village) ? c.village : "অন্যান্য" }); }}>সম্পাদনা</button>
                        {!c.studentId && (
                          <button
                            className="rounded-lg bg-green-600 px-2.5 py-1 font-semibold text-white"
                            onClick={() => {
                              const eligible = eligibleClass(childAge(c, year));
                              const cls = CLASSES.includes(eligible) ? eligible : "প্রাক-প্রাথমিক ৫+";
                              setConvertForm({ currentClass: cls, currentSection: isPrePrimaryClass(cls) ? "প্রযোজ্য নয়" : "ক", currentRoll: "" });
                              setConverting(c);
                            }}
                          >
                            শিক্ষার্থী তথ্যে পাঠান
                          </button>
                        )}
                        <button className="rounded-lg bg-red-600 px-2.5 py-1 font-semibold text-white" onClick={() => remove(c)}>মুছুন</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!paged.length && (
                  <tr><td colSpan={12} className="px-3 py-8 text-center text-slate-500">এই বছরের জরিপে কোনো শিশুর তথ্য নেই। “নতুন শিশু যোগ করুন” দিয়ে এন্ট্রি দিন।</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationControls total={filtered.length} shown={paged.length} page={safePage} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} unit="জন" />
        </div>
      )}

      {tab === "stats" && (
        <div className="mt-5 grid gap-5 print:hidden lg:grid-cols-2">
          <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow dark:bg-slate-800">
            <h2 className="mb-3 font-bold">গ্রামভিত্তিক সংখ্যা ({bn(year)})</h2>
            <table className="w-full text-sm">
              <thead><tr className="bg-green-700 text-left text-white">{["গ্রাম", "মোট", "ছাত্র", "ছাত্রী", "ভর্তি হয়েছে", "ভর্তি হয়নি"].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
              <tbody>
                {villageStats.map((r) => (
                  <tr key={r.village} className="border-t border-slate-200 dark:border-slate-700">
                    <td className="px-3 py-2 font-semibold">{r.village}</td>
                    {[r.total, r.boy, r.girl, r.enrolled, r.notEnrolled].map((v, i) => <td key={i} className="px-3 py-2">{bn(v)}</td>)}
                  </tr>
                ))}
                {!villageStats.length && <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-500">তথ্য নেই</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow dark:bg-slate-800">
            <h2 className="mb-3 font-bold">বয়স অনুযায়ী ভর্তিযোগ্য শ্রেণি (১ জানুয়ারি {bn(year)})</h2>
            <table className="w-full text-sm">
              <thead><tr className="bg-green-700 text-left text-white">{["ভর্তিযোগ্য শ্রেণি", "মোট", "ছাত্র", "ছাত্রী", "ভর্তি হয়নি"].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
              <tbody>
                {eligibleStats.map((r) => (
                  <tr key={r.cls} className="border-t border-slate-200 dark:border-slate-700">
                    <td className="px-3 py-2 font-semibold">{classDisplayLabel(r.cls)}</td>
                    {[r.total, r.boy, r.girl, r.notEnrolled].map((v, i) => <td key={i} className="px-3 py-2">{bn(v)}</td>)}
                  </tr>
                ))}
                {!eligibleStats.length && <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-500">তথ্য নেই</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "notEnrolled" && (
        <div className="mt-5 space-y-3 print:hidden">
          {notEnrolled.map((c) => (
            <div key={c._id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow dark:bg-slate-800">
              <div>
                <p className="font-bold">{c.name} <span className="font-semibold text-slate-500">({genderText(c.gender)}, {ageText(c, year)})</span></p>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  ভর্তিযোগ্য: {classDisplayLabel(eligibleClass(childAge(c, year)))} · গ্রাম: {c.village || "—"} · পিতা: {c.fatherName || "—"}
                  {c.guardianMobile ? ` · মোবাইল: ${bn(c.guardianMobile)}` : " · মোবাইল দেওয়া হয়নি"}
                </p>
              </div>
              {c.guardianMobile && (
                <div className="flex gap-2">
                  <a className="rounded-xl bg-green-700 px-4 py-2 font-bold text-white" href={`tel:+88${c.guardianMobile}`}>📞 ফোন করুন</a>
                  <a className="rounded-xl bg-blue-600 px-4 py-2 font-bold text-white" href={`sms:+88${c.guardianMobile}?&body=${encodeURIComponent(smsText(c))}`}>✉️ SMS পাঠান</a>
                </div>
              )}
            </div>
          ))}
          {!notEnrolled.length && (
            <p className="rounded-2xl bg-white p-8 text-center text-slate-500 shadow dark:bg-slate-800">
              ভর্তি হয়নি এমন শিশু নেই।
            </p>
          )}
        </div>
      )}

      {tab === "ageByClass" && (
        <div className="mt-5 overflow-x-auto rounded-2xl bg-white p-4 shadow print:hidden dark:bg-slate-800">
          <h2 className="font-bold">শ্রেণিভিত্তিক বয়সের হিসাব ({bn(currentYear)} শিক্ষাবর্ষ, ১ জানুয়ারি অনুযায়ী)</h2>
          <p className="mb-3 text-sm text-slate-500">প্রতিটি ঘরে ছাত্র/ছাত্রী/মোট। জন্মতারিখ দেওয়া শিক্ষার্থীদের হিসাব।</p>
          <AgeTable ageByClass={ageByClass} />
        </div>
      )}

      {/* প্রিন্ট/PDF এলাকা */}
      <div ref={printRef} className="child-survey-print hidden bg-white p-6 text-black print:block">
        <img src={SCHOOL_BANNER} alt="গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়" className="mx-auto w-full max-w-[900px] bg-white object-contain" />
        {printMode === "age" ? (
          <>
            <h2 className="my-4 text-center text-lg font-bold">
              শ্রেণিভিত্তিক বয়সের হিসাব ({bn(currentYear)} শিক্ষাবর্ষ)
            </h2>
            <AgeTable ageByClass={ageByClass} print />
          </>
        ) : (
          <>
            <h2 className="my-4 text-center text-lg font-bold">
              শিশু জরিপ তালিকা ({bn(year)})
            </h2>
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr>
                  {["ক্রমিক", "নাম", "লিঙ্গ", "জন্ম তারিখ", "বয়স", "ভর্তিযোগ্য শ্রেণি", "পিতা", "মাতা", "মোবাইল", "গ্রাম", "ভর্তি"].map((h) => (
                    <th key={h} className="border border-slate-400 px-2 py-1.5 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((c, i) => (
                  <tr key={c._id}>
                    <td className="border border-slate-400 px-2 py-1">{bn(i + 1)}</td>
                    <td className="border border-slate-400 px-2 py-1 font-semibold">{c.name}</td>
                    <td className="border border-slate-400 px-2 py-1">{genderText(c.gender)}</td>
                    <td className="border border-slate-400 px-2 py-1">{c.dateOfBirth ? formatDobBn(c.dateOfBirth) : "—"}</td>
                    <td className="border border-slate-400 px-2 py-1">{ageText(c, year)}</td>
                    <td className="border border-slate-400 px-2 py-1">{classDisplayLabel(eligibleClass(childAge(c, year)))}</td>
                    <td className="border border-slate-400 px-2 py-1">{c.fatherName || "—"}</td>
                    <td className="border border-slate-400 px-2 py-1">{c.motherName || "—"}</td>
                    <td className="border border-slate-400 px-2 py-1">{c.guardianMobile ? bn(c.guardianMobile) : "—"}</td>
                    <td className="border border-slate-400 px-2 py-1">{c.village || "—"}</td>
                    <td className="border border-slate-400 px-2 py-1">{c.enrolled ? "ভর্তি হয়েছে" : "ভর্তি হয়নি"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-sm font-semibold">
              মোট: {bn(filtered.length)} জন (ছাত্র {bn(filtered.filter((c) => c.gender === "ছেলে").length)}, ছাত্রী {bn(filtered.filter((c) => c.gender === "মেয়ে").length)})
            </p>
          </>
        )}
      </div>

      {/* যোগ/সম্পাদনা মডাল */}
      {form && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 print:hidden">
          <form onSubmit={save} className="relative my-8 w-full max-w-2xl rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-800">
            <button type="button" aria-label="বন্ধ করুন" className="absolute right-4 top-4 text-xl" onClick={() => { setForm(null); setEditing(null); }}>✕</button>
            <h2 className="mb-4 text-lg font-bold">{editing ? "শিশুর তথ্য সম্পাদনা" : "নতুন শিশু যোগ করুন"}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>শিশুর নাম <span className="text-red-600">*</span></label>
                <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>লিঙ্গ <span className="text-red-600">*</span></label>
                <select className={inputCls} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="">বেছে নিন</option>
                  <option value="ছেলে">ছাত্র</option>
                  <option value="মেয়ে">ছাত্রী</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>জন্ম তারিখ</label>
                <DateInput value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} className={inputCls} placeholder="যেমন: ১২-০৬-২০২১" />
                {toIsoDate(form.dateOfBirth) && (
                  <p className="mt-1 text-xs font-semibold text-green-700">
                    ১ জানুয়ারি {bn(year)} অনুযায়ী বয়স: {bn(ageOnJan1(toIsoDate(form.dateOfBirth), year))} বছর · ভর্তিযোগ্য: {classDisplayLabel(eligibleClass(ageOnJan1(toIsoDate(form.dateOfBirth), year)))}
                  </p>
                )}
              </div>
              <div>
                <label className={labelCls}>বয়স (জন্মতারিখ না জানলে, বছর)</label>
                <input className={inputCls} inputMode="numeric" value={form.ageYears} onChange={(e) => setForm({ ...form, ageYears: e.target.value.replace(/[^0-9০-৯]/g, "") })} placeholder="যেমন: ৫" />
              </div>
              <div>
                <label className={labelCls}>পিতার নাম</label>
                <input className={inputCls} value={form.fatherName} onChange={(e) => setForm({ ...form, fatherName: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>মাতার নাম</label>
                <input className={inputCls} value={form.motherName} onChange={(e) => setForm({ ...form, motherName: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>অভিভাবকের মোবাইল</label>
                <input className={inputCls} inputMode="numeric" value={form.guardianMobile} onChange={(e) => setForm({ ...form, guardianMobile: e.target.value })} placeholder="০১XXXXXXXXX" />
                {mobileError(form.guardianMobile) && (
                  <p className="mt-1 text-xs font-semibold text-red-600">{mobileError(form.guardianMobile)}</p>
                )}
              </div>
              <div>
                <label className={labelCls}>গ্রাম</label>
                <select
                  className={inputCls}
                  value={form.villageChoice || ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      villageChoice: e.target.value,
                      village:
                        e.target.value === "অন্যান্য"
                          ? VILLAGES.includes(form.village)
                            ? ""
                            : form.village
                          : e.target.value,
                    })
                  }
                >
                  <option value="">বেছে নিন</option>
                  {VILLAGES.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                  <option value="অন্যান্য">অন্যান্য</option>
                </select>
                {form.villageChoice === "অন্যান্য" && (
                  <input
                    className={`${inputCls} mt-2`}
                    value={form.village}
                    onChange={(e) =>
                      setForm({ ...form, village: e.target.value })
                    }
                    placeholder="গ্রামের নাম লিখুন"
                  />
                )}
              </div>
              <div>
                <label className={labelCls}>জরিপের বছর</label>
                <select className={inputCls} value={form.surveyYear} onChange={(e) => setForm({ ...form, surveyYear: e.target.value })}>
                  {years.map((y) => <option key={y} value={y}>{bn(y)}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>ভর্তির অবস্থা</label>
                <select className={inputCls} value={form.enrolled ? "yes" : "no"} onChange={(e) => setForm({ ...form, enrolled: e.target.value === "yes" })}>
                  <option value="no">ভর্তি হয়নি</option>
                  <option value="yes">ভর্তি হয়েছে</option>
                </select>
              </div>
              {form.enrolled && (
                <div>
                  <label className={labelCls}>কোন শ্রেণিতে ভর্তি</label>
                  <select className={inputCls} value={form.enrolledClass} onChange={(e) => setForm({ ...form, enrolledClass: e.target.value })}>
                    <option value="">বেছে নিন</option>
                    {CLASS_OPTIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
              )}
              <div className="sm:col-span-2">
                <label className={labelCls}>মন্তব্য</label>
                <input className={inputCls} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button type="submit" disabled={saving} className={btnCls}>
                {saving ? <ButtonSpinner /> : null} সংরক্ষণ করুন
              </button>
              <button type="button" className={ghostCls} onClick={() => { setForm(null); setEditing(null); }}>বাতিল</button>
            </div>
          </form>
        </div>
      )}

      {/* শিক্ষার্থী তথ্যে পাঠানো মডাল */}
      {converting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:hidden">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-800">
            <button type="button" aria-label="বন্ধ করুন" className="absolute right-4 top-4 text-xl" onClick={() => setConverting(null)}>✕</button>
            <h2 className="mb-1 text-lg font-bold">শিক্ষার্থী তথ্যে পাঠান</h2>
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">
              {converting.name}-কে {bn(currentYear)} শিক্ষাবর্ষে অটো আইডিসহ শিক্ষার্থী তথ্যে যোগ করা হবে।
            </p>
            <div className="grid gap-3">
              <div>
                <label className={labelCls}>শ্রেণি</label>
                <select
                  className={inputCls}
                  value={convertForm.currentClass}
                  onChange={(e) =>
                    setConvertForm({
                      ...convertForm,
                      currentClass: e.target.value,
                      currentSection: isPrePrimaryClass(e.target.value) ? "প্রযোজ্য নয়" : "ক",
                    })
                  }
                >
                  {CLASS_OPTIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>শাখা</label>
                <select className={inputCls} value={convertForm.currentSection} onChange={(e) => setConvertForm({ ...convertForm, currentSection: e.target.value })}>
                  <option value="ক">ক</option>
                  <option value="খ">খ</option>
                  <option value="প্রযোজ্য নয়">প্রযোজ্য নয়</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>রোল (ঐচ্ছিক)</label>
                <input className={inputCls} inputMode="numeric" value={convertForm.currentRoll} onChange={(e) => setConvertForm({ ...convertForm, currentRoll: e.target.value.replace(/[^0-9০-৯]/g, "") })} />
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button disabled={saving} className={btnCls} onClick={convert}>
                {saving ? <ButtonSpinner /> : null} পাঠান
              </button>
              <button className={ghostCls} onClick={() => setConverting(null)}>বাতিল</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AgeTable({ ageByClass, print = false }) {
  const cellCls = print
    ? "whitespace-nowrap border border-slate-400 px-1.5 py-1 text-center"
    : "whitespace-nowrap border border-slate-200 px-2.5 py-1.5 text-center dark:border-slate-700";
  const headCls = print
    ? "whitespace-nowrap border border-slate-400 px-1.5 py-1.5"
    : "whitespace-nowrap border border-green-800 px-2.5 py-2";
  const totalCls = print
    ? "border-l-2 border-l-slate-600 bg-slate-100"
    : "border-l-2 border-l-green-700 bg-slate-50 dark:bg-slate-700/40";
  const dobCls = print
    ? "border-l-2 border-l-slate-600 bg-green-50 font-semibold"
    : "border-l-2 border-l-green-700 bg-green-50 font-semibold dark:bg-green-900/30";
  return (
    <table className={`w-full border-collapse text-[12px] ${print ? "" : "min-w-[1020px]"}`}>
      <thead>
        <tr className={print ? "" : "bg-green-700 text-white"}>
          <th className={`${headCls} text-left`}>শ্রেণি</th>
          {ageByClass.ages.map((a) => (
            <th key={a} className={headCls}>{bn(a)} বছর</th>
          ))}
          <th className={`${headCls} ${print ? "" : "bg-green-800"} border-l-2 border-l-green-900`}>মোট শিক্ষার্থী</th>
          <th className={`${headCls} ${print ? "" : "bg-green-800"} border-l-2 border-l-green-900`}>জন্মতারিখ আছে</th>
        </tr>
      </thead>
      <tbody>
        {ageByClass.rows.map((r) => (
          <tr key={r.cls} className={print ? "" : "border-t border-slate-200 dark:border-slate-700"}>
            <td className={`${cellCls} text-left font-semibold`}>{classDisplayLabel(r.cls)}</td>
            {r.cells.map((c) => (
              <td key={c.age} className={cellCls}>
                {c.total ? `${bn(c.boy)}/${bn(c.girl)}/${bn(c.total)}` : "—"}
              </td>
            ))}
            <td className={`${cellCls} ${totalCls} font-bold`}>
              {bn(r.boy)}/{bn(r.girl)}/{bn(r.total)}
            </td>
            <td className={`${cellCls} ${dobCls}`}>{bn(r.withDob)}</td>
          </tr>
        ))}
        <tr className={print ? "font-bold" : "border-t-2 border-slate-300 font-bold dark:border-slate-600"}>
          <td className={`${cellCls} text-left`}>সর্বমোট</td>
          {ageByClass.ages.map((a, i) => {
            const boy = ageByClass.rows.reduce((s, r) => s + r.cells[i].boy, 0);
            const girl = ageByClass.rows.reduce((s, r) => s + r.cells[i].girl, 0);
            return (
              <td key={a} className={cellCls}>
                {boy + girl ? `${bn(boy)}/${bn(girl)}/${bn(boy + girl)}` : "—"}
              </td>
            );
          })}
          <td className={`${cellCls} ${totalCls}`}>
            {bn(ageByClass.rows.reduce((s, r) => s + r.boy, 0))}/
            {bn(ageByClass.rows.reduce((s, r) => s + r.girl, 0))}/
            {bn(ageByClass.rows.reduce((s, r) => s + r.total, 0))}
          </td>
          <td className={`${cellCls} ${dobCls}`}>
            {bn(ageByClass.rows.reduce((s, r) => s + r.withDob, 0))}
          </td>
        </tr>
      </tbody>
    </table>
  );
}
