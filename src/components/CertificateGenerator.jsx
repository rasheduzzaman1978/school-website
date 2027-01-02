"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { isAdmin } from "@/lib/roles";
import { PageLoader, Spinner } from "@/components/Loader";
import { toastInfo, toastError, toastSuccess } from "@/lib/toast";
import DateInput from "@/components/DateInput";
import { sanitizeDigits } from "@/lib/marks";
import { DEFAULT_ACADEMIC_YEAR } from "@/lib/academic-year-default";
import { SCHOOL_BANNER } from "@/lib/schoolBanner";
import { downloadElementAsPdf } from "@/lib/downloadPdf";
import { GOV_LOGO } from "@/lib/govLogo";
import { SCHOOL_LOGO } from "@/lib/schoolLogo";
import {
  DEFAULT_SCHOOL_SETTINGS,
  fetchSchoolSettings,
  isDefaultSchoolSettings,
} from "@/lib/schoolSettings";
import {
  dateInWordsBn,
  formatDobBn,
  toIsoDate,
  todayBn,
} from "@/lib/bengaliDateWords";
import {
  CLASS_OPTIONS,
  SECTIONS,
  STUDENT_ID_TOO_LONG_MESSAGE,
  apiFetch,
  canonicalStudentId,
  classDisplayLabel,
  classLabel,
  extractStudents,
  formatStudentId,
  isPrePrimaryClass,
  isStudentIdTooLong,
  nextClass,
  normalizeDigits,
  normalizeGender,
  normalizeSection,
  toBengaliDigits,
} from "@/app/student-info/shared";

const TITLES = {
  testimonial: "প্রশংসাপত্র",
  certificate: "প্রত্যয়নপত্র",
  transfer: "ছাড়পত্র",
};

const VILLAGES = ["পারকুল","কামালপুর","সেনগাঁতী","ভাগলগাছি","ফরিদপুর","হাটএকান্নপুর","চকরহিম","কোনাগাঁতী","খোশালপুর","কালাশিংবাড়ি"];
const RESULTS_API = "https://goyhatta-gps-server.onrender.com/results";
const SCHOOL = "গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়";
const ADDRESS = "গ্রাম: পারকুল, ডাকঘর: গয়হাট্টা-৬৭৬২, উল্লাপাড়া, সিরাজগঞ্জ।";

const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-green-600 dark:border-slate-600 dark:bg-slate-800 dark:text-white";
const labelCls =
  "mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200";

// নম্বর অনুযায়ী গ্রেড ও শিখনের অর্জিত মাত্রা (প্রশংসাপত্রের ছক অনুযায়ী)
const GRADE_TABLE = [
  { range: "৮০% - ১০০%", grade: "ক", level: "অতি উত্তম", min: 80 },
  { range: "৬০% - ৭৯%", grade: "খ", level: "উত্তম", min: 60 },
  { range: "৪০% - ৫৯%", grade: "গ", level: "সন্তোষজনক", min: 40 },
  { range: "৪০%-এর কম", grade: "ঘ", level: "সহায়তা প্রয়োজন", min: 0 },
];

const gradeFromPercent = (percent) =>
  GRADE_TABLE.find((g) => percent >= g.min) || GRADE_TABLE[3];

// বাংলা লেখা একরূপ করা: য়/য+়, ড়/ড+়, ঢ়/ঢ+় দুই রকমেই নাম মিলবে
const normalizeBn = (value) =>
  String(value || "")
    .normalize("NFC")
    .replace(/\u09af\u09bc/g, "\u09df")
    .replace(/\u09a1\u09bc/g, "\u09dc")
    .replace(/\u09a2\u09bc/g, "\u09dd")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

// শ্রেণির বাক্যাংশ: "পঞ্চম" / "প্রাক-প্রাথমিক (৫+ বয়সী)"

// শিক্ষার্থীর রেকর্ডের নানা আকার (currentRoll/roll ইত্যাদি) একরূপ করা,
// যাতে আইডি দিয়ে বাছলেই রোলসহ সব ঘর অটো বসে
const pickField = (s, keys) => {
  for (const k of keys) {
    const v = s?.[k];
    if (v !== undefined && v !== null && String(v).trim() !== "") return v;
  }
  return "";
};
const studentRoll = (s) =>
  pickField(s, ["currentRoll", "roll", "rollNumber", "classRoll", "studentRoll"]);
const studentClass = (s) =>
  pickField(s, ["currentClass", "className", "class", "studentClass"]);
const studentSection = (s) =>
  pickField(s, ["currentSection", "section", "studentSection"]);
const mergeStudent = (selected, base) => {
  if (!base) return selected;
  const merged = { ...base };
  for (const [k, v] of Object.entries(selected || {})) {
    if (v !== undefined && v !== null && String(v).trim() !== "") merged[k] = v;
  }
  if (!studentRoll(merged)) merged.currentRoll = studentRoll(base);
  return merged;
};

const classPhrase = (cls) => {
  const canonical = classLabel(cls);
  if (isPrePrimaryClass(canonical)) {
    const age = canonical.includes("৪") ? "৪+" : "৫+";
    return `প্রাক-প্রাথমিক (${age} বয়সী)`;
  }
  return canonical;
};

function CertTitle({ title, landscape = false }) {
  return (
    <div className={`${landscape ? "mt-4 print:mt-3" : "mt-9"} flex items-center justify-center gap-3`}>
      <span className="h-[2px] w-16 bg-gradient-to-l from-green-800 to-transparent" />
      <span className="h-2 w-2 rotate-45 bg-amber-500" />
      <p
        className={`rounded-full border-2 border-green-800 bg-gradient-to-b from-green-50 to-amber-50 px-10 py-1.5 font-extrabold tracking-wide text-green-900 shadow-sm ${landscape ? "text-[27px] print:text-[26px]" : "text-[24px]"}`}
        style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
      >
        {title}
      </p>
      <span className="h-2 w-2 rotate-45 bg-amber-500" />
      <span className="h-[2px] w-16 bg-gradient-to-r from-green-800 to-transparent" />
    </div>
  );
}

// বিদ্যালয়ের হেডার: সেটিংস ডিফল্ট থাকলে আগের ব্যানার ছবি হুবহু;
// তথ্য/লোগো বদলালে সেটিংস থেকে হেডার তৈরি হয়
function SchoolHeader({ settings, landscape = false }) {
  const info = settings || DEFAULT_SCHOOL_SETTINGS;
  if (isDefaultSchoolSettings(info)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={SCHOOL_BANNER} alt={info.name} className={`mx-auto w-full object-contain bg-white [print-color-adjust:exact] ${landscape ? "max-w-[860px] print:max-w-[205mm]" : "max-w-[720px]"}`} />
    );
  }
  return (
    <div className={`mx-auto flex items-center justify-center gap-3 bg-white [print-color-adjust:exact] ${landscape ? "max-w-[860px]" : "max-w-[720px]"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={info.logo || SCHOOL_LOGO}
        alt={info.name}
        className="h-[76px] w-[76px] shrink-0 rounded-full bg-white object-contain"
      />
      <div className="text-center">
        <p className="text-[26px] font-extrabold leading-tight text-green-800">
          {info.name}
        </p>
        <p className="text-[15px] font-semibold text-slate-800">
          {info.address}
        </p>
        <p className="text-[13px] text-slate-800">
          স্থাপিত: {info.established} খ্রিষ্টাব্দ, EMIS Code: {info.emisCode},
          School Code: {info.schoolCode}, Email: {info.email}
        </p>
      </div>
    </div>
  );
}

function GovHeader({ title, showGradeTable = false, withLogo = false, withEmblem = false, settings, landscape = false }) {
  return (
    <div className="relative text-center">
      {showGradeTable && (
        <table className="absolute -right-4 -top-4 border-collapse text-[12px] leading-snug">
          <thead>
            <tr>
              <th className="border border-slate-700 px-1.5 py-0.5">নম্বর</th>
              <th className="border border-slate-700 px-1.5 py-0.5">গ্রেড</th>
              <th className="border border-slate-700 px-1.5 py-0.5">
                শিখনের অর্জিত মাত্রা
              </th>
            </tr>
          </thead>
          <tbody>
            {GRADE_TABLE.map((g) => (
              <tr key={g.grade}>
                <td className="border border-slate-700 px-1.5 py-0.5">
                  {g.range}
                </td>
                <td className="border border-slate-700 px-1.5 py-0.5">
                  {g.grade}
                </td>
                <td className="border border-slate-700 px-1.5 py-0.5">
                  {g.level}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {withEmblem && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={GOV_LOGO}
          alt="গণপ্রজাতন্ত্রী বাংলাদেশ সরকার"
          className={`mx-auto mb-1 object-contain bg-white [print-color-adjust:exact] ${landscape ? "h-[42px] w-[42px] print:h-[11mm] print:w-[11mm]" : "h-[56px] w-[56px]"}`}
        />
      )}
      <p className={`${landscape ? "text-[14px] leading-5 print:text-[13px]" : "text-[15px]"} font-semibold`}>গণপ্রজাতন্ত্রী বাংলাদেশ সরকার</p>
      <p className={landscape ? "text-[14px] leading-5 print:text-[13px]" : "text-[15px]"}>প্রাথমিক ও গণশিক্ষা মন্ত্রণালয়</p>
      <p className={landscape ? "text-[14px] leading-5 print:text-[13px]" : "text-[15px]"}>প্রাথমিক শিক্ষা অধিদপ্তর</p>
      <div className="mt-2">
        <SchoolHeader settings={settings} landscape={landscape} />
      </div>
      <div className="mx-auto mt-2 h-[3px] w-full bg-gradient-to-r from-transparent via-green-800 to-transparent" style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }} />
    </div>
  );
}

function TransferHeader({ title, settings }) {
  return (
    <div className="text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={GOV_LOGO}
        alt="গণপ্রজাতন্ত্রী বাংলাদেশ সরকার"
        className="mx-auto mb-2 h-[52px] w-[52px] object-contain bg-white [print-color-adjust:exact]"
      />
      <SchoolHeader settings={settings} />
    </div>
  );
}

function CertificateFrameOrnaments() {
  const corner =
    "pointer-events-none absolute z-20 h-14 w-14 border-amber-500 [print-color-adjust:exact]";
  const diamond =
    "pointer-events-none absolute z-20 h-3 w-3 rotate-45 border border-amber-600 bg-green-800 [print-color-adjust:exact]";
  return (
    <>
      <span className={`${corner} left-1.5 top-1.5 rounded-tl-[22px] border-l-4 border-t-4`} />
      <span className={`${corner} right-1.5 top-1.5 rounded-tr-[22px] border-r-4 border-t-4`} />
      <span className={`${corner} bottom-1.5 left-1.5 rounded-bl-[22px] border-b-4 border-l-4`} />
      <span className={`${corner} bottom-1.5 right-1.5 rounded-br-[22px] border-b-4 border-r-4`} />
      <span className={`${diamond} left-[26px] top-[26px]`} />
      <span className={`${diamond} right-[26px] top-[26px]`} />
      <span className={`${diamond} bottom-[26px] left-[26px]`} />
      <span className={`${diamond} bottom-[26px] right-[26px]`} />
      <span className="pointer-events-none absolute inset-2 z-0 rounded-[18px] border border-amber-500/50 [print-color-adjust:exact]" />
    </>
  );
}

function HeadTeacherSignature({
  withPlace = false,
  name = "মোঃ রাশেদুজ্জামান",
  designation = "প্রধান শিক্ষক (ভারপ্রাপ্ত)",
  schoolName = SCHOOL,
  signature = null,
}) {
  return (
    <div className="text-center">
      <div className="mb-1 flex h-12 w-48 items-end justify-center border-b border-slate-600">
        {signature && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={signature} alt="প্রধান শিক্ষকের স্বাক্ষর" className="max-h-12 max-w-full object-contain [print-color-adjust:exact]" />
        )}
      </div>
      <p className="font-bold">{name || "\u00a0"}</p>
      <p className="text-sm">{designation}</p>
      <p className="text-sm">{schoolName}</p>
      {withPlace && <p className="text-sm">উল্লাপাড়া, সিরাজগঞ্জ।</p>}
    </div>
  );
}

export default function CertificateGenerator({ type }) {
  const title = TITLES[type] || "সনদপত্র";
  const isLandscape = type === "testimonial" || type === "certificate";
  const certRef = useRef(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const { data: session, isPending } = authClient.useSession();

  const [students, setStudents] = useState([]);
  const [schoolSettings, setSchoolSettings] = useState({
    ...DEFAULT_SCHOOL_SETTINGS,
  });
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [loadTick, setLoadTick] = useState(0);
  const [query, setQuery] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [filterRoll, setFilterRoll] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [yearStudents, setYearStudents] = useState(null);
  const [yearLoading, setYearLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [villageCustom, setVillageCustom] = useState(false);
  const [gradeNote, setGradeNote] = useState("");
  const [teacherSignatures, setTeacherSignatures] = useState([]);
  const [classTeacherSignature, setClassTeacherSignature] = useState(null);

  const [form, setForm] = useState({
    studentId: "",
    name: "",
    gender: "ছেলে",
    fatherName: "",
    motherName: "",
    village: "",
    upazila: "উল্লাপাড়া",
    district: "সিরাজগঞ্জ",
    dateOfBirth: "",
    currentClass: "পঞ্চম",
    currentSection: "ক",
    currentRoll: "",
    academicYear: toBengaliDigits(DEFAULT_ACADEMIC_YEAR),
    admissionYear: "",
  });

  const [extra, setExtra] = useState({
    refNo: `গমসপ্রাবি/${title}/${toBengaliDigits(new Date().getFullYear())}/`,
    date: todayBn(),
    grade: "",
    gradeLevel: "",
    religion: "ইসলাম",
    prePrimaryTeacher: "",
    purpose: "",
    remarks: "",
    studiedUpTo: "",
    examsParticipated: "প্রথম ও দ্বিতীয়",
    headTeacherName: "মোঃ রাশেদুজ্জামান",
    headTeacherDesignation: "প্রধান শিক্ষক (ভারপ্রাপ্ত)",
  });

  const gradeTouchedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    fetchSchoolSettings().then((settings) => {
      if (!cancelled) setSchoolSettings(settings);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const setEx = (key) => (e) => setExtra({ ...extra, [key]: e.target.value });

  // শিক্ষকদের স্বাক্ষর (শুধু Admin লগইনে)
  useEffect(() => {
    if (!isAdmin(session?.user)) return;
    fetch("/api/teacher-signatures", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => setTeacherSignatures(data?.teachers || []))
      .catch(() => {});
  }, [session?.user]);

  const headSignature =
    teacherSignatures.find((t) => t.id === session?.user?.id)?.signature || null;

  useEffect(() => {
    if (!isAdmin(session?.user)) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { ok, data } = await apiFetch("");
      if (cancelled) return;
      setLoading(false);
      if (ok) setStudents(extractStudents(data));
      else
        setLoadError(
          "শিক্ষার্থীর তালিকা আনা যাচ্ছে না। হাতে লিখে তথ্য বসাতে পারবেন।"
        );
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id, loadTick]);

  // শিক্ষাবর্ষ বাছলে ওই বছরের শ্রেণি/শাখা/রোল অনুযায়ী তালিকা (year-history)
  useEffect(() => {
    if (!filterYear || !isAdmin(session?.user)) {
      setYearStudents(null);
      return;
    }
    let cancelled = false;
    setYearLoading(true);
    (async () => {
      const { ok, data } = await apiFetch(`/year-history?year=${filterYear}`);
      if (cancelled) return;
      setYearLoading(false);
      setYearStudents(ok ? extractStudents(data) : []);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterYear, session?.user?.id]);

  const results = useMemo(() => {
    const q = query.trim();
    const rollNorm = normalizeDigits(filterRoll).trim();
    if (!q && !filterClass && !filterSection && !rollNorm && !filterYear)
      return [];
    const qId = canonicalStudentId(q);
    const qNorm = normalizeDigits(q).replace(/[-\s]/g, "");
    const qBn = normalizeBn(q);
    const source =
      filterYear && Array.isArray(yearStudents) ? yearStudents : students;
    return source
      .filter((s) => {
        const idNorm = String(s.studentId || "").replace(/[-\s]/g, "");
        const matchesQuery =
          !q ||
          canonicalStudentId(s.studentId) === qId ||
          (qNorm && idNorm.includes(qNorm)) ||
          normalizeBn(s.name).includes(qBn);
        return (
          matchesQuery &&
          (!filterClass || classLabel(studentClass(s)) === classLabel(filterClass)) &&
          (!filterSection || normalizeSection(studentSection(s)) === normalizeSection(filterSection)) &&
          (!rollNorm || normalizeDigits(studentRoll(s)) === rollNorm) &&
          (!filterYear ||
            String(s.academicYear || "") === String(filterYear))
        );
      })
      .slice(0, 20);
  }, [query, students, yearStudents, filterClass, filterSection, filterRoll, filterYear]);

  const selectStudent = (selected) => {
    gradeTouchedRef.current = false;
    const base = students.find(
      (x) => canonicalStudentId(x.studentId) === canonicalStudentId(selected.studentId)
    );
    const s = mergeStudent(selected, base);
    setForm({
      studentId: formatStudentId(s.studentId),
      name: s.name || "",
      gender: normalizeGender(s.gender) || "ছেলে",
      fatherName: s.fatherName || "",
      motherName: s.motherName || "",
      village: s.village || "",
      upazila: s.upazila || "উল্লাপাড়া",
      district: s.district || "সিরাজগঞ্জ",
      dateOfBirth: toIsoDate(s.dateOfBirth),
      currentClass: classLabel(studentClass(s)) || "পঞ্চম",
      currentSection: studentSection(s) || "প্রযোজ্য নয়",
      currentRoll: toBengaliDigits(studentRoll(s)),
      academicYear: toBengaliDigits(
        s.academicYear || DEFAULT_ACADEMIC_YEAR
      ),
      admissionYear: toBengaliDigits(s.admissionYear || ""),
    });
    setExtra((prev) => ({
      ...prev,
      grade: "",
      gradeLevel: "",
      studiedUpTo: classLabel(studentClass(s)) || prev.studiedUpTo,
    }));
    setVillageCustom(!!s.village && !VILLAGES.includes(s.village));
    setQuery("");
    setShowResults(false);
  };

  // আইডির ঘরে সরাসরি আইডি লিখলেও লিঙ্গসহ তথ্য বসে যাবে
  const lastFilledIdRef = useRef("");
  useEffect(() => {
    const cid = canonicalStudentId(form.studentId);
    if (!cid || cid === lastFilledIdRef.current) return;
    const found = students.find(
      (s) => canonicalStudentId(s.studentId) === cid
    );
    if (found) {
      lastFilledIdRef.current = cid;
      selectStudent(found);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.studentId, students]);

  // প্রশংসাপত্র: চূড়ান্ত মূল্যায়নের ফলাফল থেকে গ্রেড নিজে নিজে আসবে
  const cid = canonicalStudentId(form.studentId);
  const yearNum = normalizeDigits(form.academicYear);
  useEffect(() => {
    if (type !== "testimonial" || !cid || gradeTouchedRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(RESULTS_API, { cache: "no-store" });
        if (!res.ok) throw new Error("results fetch failed");
        const all = await res.json();
        if (cancelled || gradeTouchedRef.current) return;
        const record = (Array.isArray(all) ? all : []).find(
          (r) =>
            canonicalStudentId(r.studentId) === cid &&
            String(r.academicYear) === String(yearNum) &&
            String(r.examName || "")
              .replace(/\u09a1\u09bc/g, "\u09dc")
              .includes("\u099a\u09c2\u09dc\u09be\u09a8\u09cd\u09a4")
        );
        if (!record) {
          setGradeNote(
            "এই শিক্ষাবর্ষের চূড়ান্ত মূল্যায়নের ফলাফল পাওয়া যায়নি; গ্রেড হাতে বসান।"
          );
          return;
        }
        const subjectMarks = Object.values(record.subjects || {}).filter(
          (v) => v !== null && v !== undefined && v !== "" && !Number.isNaN(Number(v))
        );
        const count = subjectMarks.length;
        const total = Number(record.total) || 0;
        if (!count) return;
        const percent = (total / (count * 100)) * 100;
        const g = gradeFromPercent(percent);
        setExtra((prev) => ({ ...prev, grade: g.grade, gradeLevel: g.level }));
        setGradeNote(
          `চূড়ান্ত মূল্যায়ন: মোট ${toBengaliDigits(total)}/${toBengaliDigits(count * 100)} (${toBengaliDigits(percent.toFixed(1))}%) — গ্রেড নিজে নিজে বসেছে, প্রয়োজনে বদলাতে পারবেন।`
        );
      } catch {
        if (!cancelled)
          setGradeNote("ফলাফল আনা যায়নি; গ্রেড হাতে বসান।");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [type, cid, yearNum]);

  if (isPending) {
    return <PageLoader title="লোড হচ্ছে…" />;
  }

  if (!session?.user || !isAdmin(session.user)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="mb-3 text-2xl font-bold text-slate-900 dark:text-white">
          {title}
        </h1>
        <p className="mb-6 text-slate-600 dark:text-slate-300">
          সনদপত্র তৈরি শুধু Admin (প্রধান শিক্ষক)-এর জন্য।{" "}
          {session?.user
            ? "আপনার অ্যাকাউন্টে এই অনুমতি নেই।"
            : `${title} তৈরি করতে আগে Admin হিসেবে লগইন করুন।`}
        </p>
        <Link
          href="/login"
          className="inline-block rounded-xl bg-green-600 px-6 py-3 font-bold text-white hover:bg-green-700"
        >
          লগইন করুন
        </Link>
      </div>
    );
  }

  const name = form.name || "………………";
  const father = form.fatherName || "………………";
  const mother = form.motherName || "………………";
  const cls = form.currentClass;
  const section = form.currentSection === "প্রযোজ্য নয়" ? "—" : form.currentSection;
  const roll =
    toBengaliDigits(normalizeDigits(form.currentRoll) || form.currentRoll) ||
    "……";
  const sid = form.studentId ? formatStudentId(form.studentId) : "………………";
  const year =
    toBengaliDigits(normalizeDigits(form.academicYear) || form.academicYear) ||
    "……";
  const dob = formatDobBn(form.dateOfBirth) || "………………";
  const dobWords = dateInWordsBn(form.dateOfBirth) || "………………";
  const village = form.village || "………………";
  const grade = extra.grade || "…";
  const gradeLevel = extra.gradeLevel || "………………";
  const studiedUpTo = extra.studiedUpTo || cls;
  const next = nextClass(cls);

  const schoolName = schoolSettings.name || SCHOOL;
  const schoolIsDefault = isDefaultSchoolSettings(schoolSettings);
  // উদ্দেশ্য/মন্তব্য যোগ হলে লেখা ছোট হয়ে এক পেজেই থাকবে
  const extraLen = (extra.purpose || "").length + (extra.remarks || "").length;
  const compact = extraLen > 420 ? 3 : extraLen > 200 ? 2 : extraLen > 0 ? 1 : 0;
  const bodyCls = isLandscape
    ? [
        "space-y-3 text-[19px] leading-9 print:space-y-2 print:text-[17px] print:leading-7",
        "space-y-3 text-[17px] leading-8 print:text-[16px] print:leading-7",
        "space-y-2 text-[15.5px] leading-7 print:text-[14.5px] print:leading-6",
        "space-y-1.5 text-[14px] leading-6 print:text-[13px] print:leading-5",
      ][compact]
    : [
        "space-y-4 text-[16.5px] leading-8",
        "space-y-3 text-[15.5px] leading-7",
        "space-y-2 text-[14.5px] leading-6",
        "space-y-1.5 text-[13.5px] leading-5",
      ][compact];

  let body = null;
  if (type === "testimonial") {
    body = (
      <>
        <p>
          এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, <b>{name}</b>, পিতা: <b>{father}</b>,
          মাতা: <b>{mother}</b>, {schoolName} থেকে {year} খ্রিষ্টাব্দ শিক্ষাবর্ষে{" "}
          {classPhrase(cls)} শ্রেণিতে অধ্যয়ন শেষে তৃতীয় প্রান্তিক (চূড়ান্ত)
          মূল্যায়নে অংশগ্রহণ করে “{grade}” গ্রেডে উত্তীর্ণ হয়েছে। তার শিখনের
          অর্জিত মাত্রা “{gradeLevel}”। তার শ্রেণি রোল: {roll}, শাখা: {section}{" "}
          এবং ভর্তি বহি অনুযায়ী জন্মতারিখ: {dob} খ্রিষ্টাব্দ (কথায়: {dobWords}
          )।
        </p>
        <p>
          আমার জানামতে, সে উত্তম চরিত্রের অধিকারী। আমি তার সর্বাঙ্গীণ সাফল্য ও
          উজ্জ্বল ভবিষ্যৎ কামনা করি।
          {extra.remarks ? ` ${extra.remarks}` : ""}
        </p>
      </>
    );
  } else if (type === "certificate") {
    body = (
      <>
        <p>
          এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, <b>{name}</b>, রোল নং: {roll},
          শাখা: {section}, পিতা: <b>{father}</b>, মাতা: <b>{mother}</b>,
          গ্রাম: {village}, উপজেলা: {form.upazila || "………………"}, জেলা:{" "}
          {form.district || "………………"} — {schoolName}য়ের {classPhrase(cls)}{" "}
          শ্রেণির {year} শিক্ষাবর্ষের একজন নিয়মিত শিক্ষার্থী ছিল। বিদ্যালয়ের
          ভর্তি রেজিস্টার অনুযায়ী তার জন্মতারিখ: {dob} খ্রিষ্টাব্দ (কথায়:{" "}
          {dobWords})।
          {isPrePrimaryClass(cls)
            ? ` সে জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (NCTB) প্রণীত প্রাক-প্রাথমিক শিক্ষাক্রমের নির্ধারিত শিখন-শেখানো কার্যক্রমে সক্রিয়ভাবে অংশগ্রহণ করেছে এবং সফলতার সাথে প্রাক-প্রাথমিক শিক্ষা সমাপ্ত করেছে। ফলে সে ${next ? classDisplayLabel(next) : "প্রথম শ্রেণি"}তে ভর্তি হওয়ার উপযুক্ততা অর্জন করেছে।`
            : next
              ? ` সে সফলতার সাথে ${classDisplayLabel(cls)}র শিক্ষা সমাপ্ত করেছে। ফলে সে ${classDisplayLabel(next)}তে ভর্তি হওয়ার উপযুক্ততা অর্জন করেছে।`
              : ""}
        </p>
        <p>
          {extra.purpose ? `${extra.purpose} ` : ""}
          {extra.remarks ? `${extra.remarks} ` : ""}
          আমার জানামতে, সে অত্যন্ত ভদ্র, বিনয়ী, নম্র ও নিয়মানুবর্তী। আমি তার
          সুস্বাস্থ্য, সুন্দর জীবন ও উজ্জ্বল ভবিষ্যৎ কামনা করি।
        </p>
      </>
    );
  } else {
    body = (
      <>
        <p>
          এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, <b>{name}</b>, পিতা: <b>{father}</b>,
          মাতা: <b>{mother}</b>, গ্রাম: {village}
          {schoolIsDefault
            ? ", ডাকঘর: গয়হাট্টা-৬৭৬২, উপজেলা: উল্লাপাড়া, জেলা: সিরাজগঞ্জ"
            : `, ${schoolSettings.address}`}
          —{schoolName}য়ের {classPhrase(cls)}{" "}
          শ্রেণির একজন নিয়মিত শিক্ষার্থী ছিল। তার রোল নম্বর: {roll}, শাখা:{" "}
          {section}, জন্মতারিখ: {dob} খ্রি. ({dobWords}), জাতীয়তা: বাংলাদেশি
          এবং ধর্ম: {extra.religion || "ইসলাম"}।
        </p>
        <p>
          সে {year} শিক্ষাবর্ষে অনুষ্ঠিত {extra.examsParticipated} প্রান্তিক মূল্যায়ন
          পরীক্ষায় অংশগ্রহণ করে সন্তোষজনক ফলাফল অর্জন করেছে। সে অত্র বিদ্যালয়ে{" "}
          {classPhrase(studiedUpTo)} শ্রেণি পর্যন্ত অধ্যয়ন করেছে। বর্তমানে
          অভিভাবকের আবেদনের পরিপ্রেক্ষিতে অন্য বিদ্যালয়ে ভর্তির উদ্দেশ্যে তাকে
          অত্র বিদ্যালয় থেকে ছাড়পত্র প্রদান করা হলো। বিদ্যালয়ের নিকট তার কোনো
          বকেয়া পাওনা বা দায়-দেনা নেই।
          {extra.remarks ? ` ${extra.remarks}` : ""}
        </p>
        <p>
          আমার জানামতে, সে উত্তম চরিত্রের অধিকারী। আমি তার উজ্জ্বল ভবিষ্যৎ,
          জীবনের সর্বাঙ্গীণ মঙ্গল ও সাফল্য কামনা করি।
        </p>
      </>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .certificate-print,
          .certificate-print * {
            visibility: visible;
          }
          .certificate-print {
            position: absolute;
            left: 0;
            top: 0;
            width: ${isLandscape ? "296mm" : "209mm"};
            height: ${isLandscape ? "209mm" : "296mm"};
            box-shadow: none !important;
            border-radius: 0 !important;
            padding: ${isLandscape ? "5mm" : "8mm"} !important;
            overflow: hidden !important;
          }
          @page {
            size: A4 ${isLandscape ? "landscape" : "portrait"};
            margin: 0;
          }
        }
      `}</style>

      <h1 className="mb-2 text-3xl font-extrabold text-slate-900 dark:text-white">
        {title}
      </h1>
      <p className="mb-6 text-slate-600 dark:text-slate-300">
        আইডি, নাম, শ্রেণি, শাখা, রোল বা শিক্ষাবর্ষ দিয়ে শিক্ষার্থী খুঁজুন, তথ্য যাচাই করে প্রিন্ট করুন।
        শিক্ষার্থী না পাওয়া গেলে হাতে লিখেও তথ্য বসানো যাবে।
      </p>

      <div className={isLandscape ? "grid gap-8" : "grid gap-8 lg:grid-cols-2"}>
        {/* ফর্ম */}
        <div className="space-y-5 print:hidden">
          <div className="relative">
            <label className={labelCls}>শিক্ষার্থী খুঁজুন (আইডি / নাম / শ্রেণি / শাখা / রোল / শিক্ষাবর্ষ)</label>
            <input
              className={inputCls}
              value={query}
              onChange={(e) => { setQuery(e.target.value); setShowResults(true); }}
              placeholder="যেমন: ২০২২০০০১ বা ২২১ বা নামের অংশ"
            />
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className={labelCls}>শ্রেণি</label>
                <select className={inputCls} value={filterClass} onChange={(e) => { setFilterClass(e.target.value); setShowResults(true); }}>
                  <option value="">সব শ্রেণি</option>
                  {CLASS_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>শাখা</label>
                <select className={inputCls} value={filterSection} onChange={(e) => { setFilterSection(e.target.value); setShowResults(true); }}>
                  <option value="">সব শাখা</option>
                  {SECTIONS.map((sec) => (
                    <option key={sec} value={sec}>{sec}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>রোল</label>
                <input className={inputCls} inputMode="numeric" value={filterRoll} onChange={(e) => { setFilterRoll(sanitizeDigits(e.target.value)); setShowResults(true); }} placeholder="যেমন: ১" />
              </div>
              <div>
                <label className={labelCls}>শিক্ষাবর্ষ</label>
                <select className={inputCls} value={filterYear} onChange={(e) => { setFilterYear(e.target.value); setShowResults(true); }}>
                  <option value="">সব শিক্ষাবর্ষ</option>
                  {[2026, 2027, 2028, 2029, 2030].map((y) => (
                    <option key={y} value={y}>{toBengaliDigits(y)}</option>
                  ))}
                </select>
              </div>
            </div>
            {showResults && (query.trim() || filterClass || filterSection || filterRoll || filterYear) &&
              results.length === 0 &&
              !loading &&
              !yearLoading &&
              students.length > 0 && (
                <p className="mt-2 text-sm font-semibold text-red-600">
                  এই শর্তে কোনো শিক্ষার্থী পাওয়া যায়নি। আইডি/নাম/শ্রেণি/শাখা/রোল/শিক্ষাবর্ষ যাচাই করুন।
                </p>
              )}
            {yearLoading && (
              <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                <Spinner className="h-3.5 w-3.5" /> {toBengaliDigits(filterYear)} শিক্ষাবর্ষের তালিকা আনা হচ্ছে…
              </p>
            )}
            {loading && (
              <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                <Spinner className="h-3.5 w-3.5" /> তালিকা আনা হচ্ছে…
              </p>
            )}
            {loadError && (
              <p className="mt-1 text-xs text-red-600">
                {loadError}{" "}
                <button
                  type="button"
                  onClick={() => setLoadTick((v) => v + 1)}
                  className="font-bold underline"
                >
                  আবার চেষ্টা করুন
                </button>
              </p>
            )}
            {showResults && results.length > 0 && (
              <div className="mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-600 dark:bg-slate-800">
                {results.map((s) => (
                  <button
                    key={s.studentId}
                    onClick={() => selectStudent(s)}
                    className="block w-full px-4 py-2.5 text-left text-sm text-slate-800 hover:bg-green-50 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    <b>{s.name}</b> — {classDisplayLabel(studentClass(s))},
                    শাখা {studentSection(s) === "প্রযোজ্য নয়" ? "—" : studentSection(s)}, রোল{" "}
                    {toBengaliDigits(studentRoll(s))}, শিক্ষাবর্ষ{" "}
                    {toBengaliDigits(s.academicYear || "")} (
                    {formatStudentId(s.studentId)})
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>
                নাম <span className="text-red-500">*</span>
              </label>
              <input
                className={inputCls}
                value={form.name}
                onChange={set("name")}
              />
            </div>
            <div>
              <label className={labelCls}>আইডি</label>
              <input
                className={inputCls}
                value={form.studentId}
                onChange={set("studentId")}
                placeholder="যেমন: ২০২৬০০০১"
              />
              {isStudentIdTooLong(form.studentId) && (
                <p
                  role="alert"
                  className="mt-1 text-sm font-semibold text-red-600"
                >
                  {STUDENT_ID_TOO_LONG_MESSAGE}
                </p>
              )}
            </div>
            <div>
              <label className={labelCls}>পিতার নাম</label>
              <input
                className={inputCls}
                value={form.fatherName}
                onChange={set("fatherName")}
              />
            </div>
            <div>
              <label className={labelCls}>মাতার নাম</label>
              <input
                className={inputCls}
                value={form.motherName}
                onChange={set("motherName")}
              />
            </div>
            <div>
              <label className={labelCls}>লিঙ্গ</label>
              <select
                className={inputCls}
                value={form.gender}
                onChange={set("gender")}
              >
                <option value="ছেলে">ছাত্র</option>
                <option value="মেয়ে">ছাত্রী</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>জন্ম তারিখ</label>
              <DateInput
                className={inputCls}
                value={form.dateOfBirth}
                onChange={set("dateOfBirth")}
              />
              {form.dateOfBirth && (
                <p className="mt-1 text-xs text-slate-500">
                  {formatDobBn(form.dateOfBirth)} (কথায়:{" "}
                  {dateInWordsBn(form.dateOfBirth)})
                </p>
              )}
            </div>
            <div>
              <label className={labelCls}>
                শ্রেণি <span className="text-red-500">*</span>
              </label>
              <select
                className={inputCls}
                value={form.currentClass}
                onChange={set("currentClass")}
              >
                {CLASS_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>
                শাখা <span className="text-red-500">*</span>
              </label>
              <select
                className={inputCls}
                value={form.currentSection}
                onChange={set("currentSection")}
              >
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>
                রোল <span className="text-red-500">*</span>
              </label>
              <input
                className={inputCls}
                inputMode="numeric"
                value={form.currentRoll}
                onChange={(e) =>
                  setForm({ ...form, currentRoll: sanitizeDigits(e.target.value) })
                }
              />
            </div>
            <div>
              <label className={labelCls}>
                শিক্ষাবর্ষ <span className="text-red-500">*</span>
              </label>
              <input
                className={inputCls}
                inputMode="numeric"
                value={form.academicYear}
                onChange={set("academicYear")}
              />
            </div>
            {(type === "transfer" || type === "certificate") && (
              <>
                <div>
                  <label className={labelCls}>গ্রাম</label>
                  <select
                    className={inputCls}
                    value={villageCustom ? "অন্যান্য" : form.village}
                    onChange={(e) => {
                      if (e.target.value === "অন্যান্য") {
                        setVillageCustom(true);
                        setForm({ ...form, village: "" });
                      } else {
                        setVillageCustom(false);
                        setForm({ ...form, village: e.target.value });
                      }
                    }}
                  >
                    <option value="">গ্রাম বেছে নিন</option>
                    {VILLAGES.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                    <option value="অন্যান্য">অন্যান্য</option>
                  </select>
                  {villageCustom && (
                    <input
                      className={`${inputCls} mt-2`}
                      value={form.village}
                      onChange={set("village")}
                      placeholder="গ্রামের নাম লিখুন"
                    />
                  )}
                </div>
                <div>
                  <label className={labelCls}>উপজেলা</label>
                  <input className={inputCls} value={form.upazila} onChange={set("upazila")} />
                </div>
                <div>
                  <label className={labelCls}>জেলা</label>
                  <input className={inputCls} value={form.district} onChange={set("district")} />
                </div>
              </>
            )}
            {type === "transfer" && (
              <>
                <div>
                  <label className={labelCls}>ধর্ম</label>
                  <input
                    className={inputCls}
                    value={extra.religion}
                    onChange={setEx("religion")}
                  />
                </div>
                <div>
                  <label className={labelCls}>কোন শ্রেণি পর্যন্ত পড়েছে</label>
                  <select
                    className={inputCls}
                    value={extra.studiedUpTo || form.currentClass}
                    onChange={setEx("studiedUpTo")}
                  >
                    {CLASS_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>কোন পরীক্ষায় অংশগ্রহণ করেছে</label>
                  <select
                    className={inputCls}
                    value={extra.examsParticipated}
                    onChange={setEx("examsParticipated")}
                  >
                    <option value="প্রথম">প্রথম প্রান্তিক মূল্যায়ন</option>
                    <option value="দ্বিতীয়">দ্বিতীয় প্রান্তিক মূল্যায়ন</option>
                    <option value="প্রথম ও দ্বিতীয়">
                      প্রথম ও দ্বিতীয় প্রান্তিক মূল্যায়ন
                    </option>
                    <option value="প্রথম, দ্বিতীয় ও চূড়ান্ত">
                      প্রথম, দ্বিতীয় ও চূড়ান্ত মূল্যায়ন
                    </option>
                  </select>
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>সূত্র</label>
              <input
                className={inputCls}
                value={extra.refNo}
                onChange={setEx("refNo")}
              />
            </div>
            <div>
              <label className={labelCls}>তারিখ</label>
              <input
                className={inputCls}
                value={extra.date}
                onChange={setEx("date")}
                placeholder="যেমন: ৩০-১২-২০২৬"
              />
            </div>
            {type === "testimonial" && (
              <>
                <div>
                  <label className={labelCls}>গ্রেড</label>
                  <select
                    className={inputCls}
                    value={extra.grade}
                    onChange={(e) => {
                      gradeTouchedRef.current = true;
                      const g = GRADE_TABLE.find(
                        (x) => x.grade === e.target.value
                      );
                      setExtra({
                        ...extra,
                        grade: e.target.value,
                        gradeLevel: g ? g.level : extra.gradeLevel,
                      });
                    }}
                  >
                    <option value="">নির্বাচন করুন</option>
                    {GRADE_TABLE.map((g) => (
                      <option key={g.grade} value={g.grade}>
                        {g.grade} ({g.range})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>শিখনের অর্জিত মাত্রা</label>
                  <input
                    className={inputCls}
                    value={extra.gradeLevel}
                    onChange={(e) => {
                      gradeTouchedRef.current = true;
                      setEx("gradeLevel")(e);
                    }}
                  />
                </div>
                {gradeNote && (
                  <p className="text-xs text-slate-500 sm:col-span-2">
                    {gradeNote}
                  </p>
                )}
              </>
            )}
            <>
                <div>
                  <label className={labelCls}>শ্রেণি শিক্ষক বেছে নিন (স্বাক্ষরসহ)</label>
                  <select
                    className={inputCls}
                    value=""
                    onChange={(e) => {
                      const t = teacherSignatures.find((x) => x.id === e.target.value);
                      if (!t) return;
                      setExtra((prev) => ({ ...prev, prePrimaryTeacher: t.name }));
                      setClassTeacherSignature(t.signature || null);
                    }}
                  >
                    <option value="">— শিক্ষক বেছে নিন —</option>
                    {teacherSignatures.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}{t.signature ? " (স্বাক্ষর আছে)" : " (স্বাক্ষর নেই)"}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>শ্রেণি শিক্ষকের নাম</label>
                  <input
                    className={inputCls}
                    value={extra.prePrimaryTeacher}
                    onChange={(e) => {
                      setEx("prePrimaryTeacher")(e);
                      setClassTeacherSignature(null);
                    }}
                    placeholder="স্বাক্ষরের নিচে আসবে"
                  />
                </div>
                <div>
                  <label className={labelCls}>প্রধান শিক্ষকের নাম</label>
                  <input
                    className={inputCls}
                    value={extra.headTeacherName}
                    onChange={setEx("headTeacherName")}
                    placeholder="স্বাক্ষরের নিচে আসবে"
                  />
                </div>
                <div>
                  <label className={labelCls}>প্রধান শিক্ষকের পদবি</label>
                  <input
                    className={inputCls}
                    value={extra.headTeacherDesignation}
                    onChange={setEx("headTeacherDesignation")}
                    placeholder="যেমন: প্রধান শিক্ষক (ভারপ্রাপ্ত)"
                  />
                </div>
                {type === "certificate" && (
                <div className="sm:col-span-2">
                  <label className={labelCls}>উদ্দেশ্য / অতিরিক্ত বক্তব্য</label>
                  <textarea
                    className={inputCls}
                    rows={2}
                    value={extra.purpose}
                    onChange={setEx("purpose")}
                    placeholder="যেমন: উপবৃত্তির আবেদনের জন্য এই প্রত্যয়নপত্র প্রদান করা হলো।"
                  />
                </div>
                )}
            </>
            <div className="sm:col-span-2">
              <label className={labelCls}>মন্তব্য (ঐচ্ছিক)</label>
              <textarea
                className={inputCls}
                rows={2}
                value={extra.remarks}
                onChange={setEx("remarks")}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => {
                toastInfo("প্রিন্টের জন্য তৈরি হচ্ছে…");
                window.print();
              }}
              className="w-full rounded-xl bg-green-600 px-6 py-3 font-bold text-white hover:bg-green-700 sm:w-auto"
            >
              🖨️ প্রিন্ট করুন
            </button>
            <button
              disabled={downloadingPdf}
              onClick={async () => {
                if (!certRef.current || downloadingPdf) return;
                setDownloadingPdf(true);
                try {
                  await downloadElementAsPdf(certRef.current, {
                    filename: `${title}.pdf`,
                    orientation: isLandscape ? "landscape" : "portrait",
                    width: isLandscape ? 1123 : 794,
                  });
                  toastSuccess("PDF ডাউনলোড হয়েছে।");
                } catch (e) {
                  toastError(`PDF তৈরি করা যায়নি। ${e?.message || "আবার চেষ্টা করুন।"}`);
                } finally {
                  setDownloadingPdf(false);
                }
              }}
              className="w-full rounded-xl bg-emerald-700 px-6 py-3 font-bold text-white hover:bg-emerald-800 disabled:opacity-60 sm:w-auto"
            >
              ⬇️ PDF ডাউনলোড
            </button>
          </div>
        </div>

        {/* প্রিভিউ — PDF ফরম্যাট অনুযায়ী */}
        <div>
          <div ref={certRef} className={`certificate-print relative overflow-hidden border-[3px] border-green-900 bg-white p-2 text-slate-900 shadow-lg ${isLandscape ? "print:h-[209mm]" : ""}`}>
            <div
              className={`relative flex h-full flex-col overflow-hidden rounded-[20px] border-2 border-amber-500/90 print:h-full print:min-h-0 ${isLandscape ? "aspect-[297/210] px-12 py-6 print:aspect-auto print:px-[10mm] print:pt-[3mm] print:pb-0" : "min-h-[760px] px-7 py-6"}`}
              style={{
                outline: "1px solid rgba(22,101,52,0.55)",
                outlineOffset: "3px",
                printColorAdjust: "exact",
                WebkitPrintColorAdjust: "exact",
              }}
            >
            <CertificateFrameOrnaments />
                        <div className="relative z-10 flex flex-1 flex-col">
              {type === "transfer" ? (
                <TransferHeader title={title} settings={schoolSettings} />
              ) : (
                <GovHeader
                  title={title}
                  showGradeTable={type === "testimonial"}
                  withLogo
                  withEmblem
                  settings={schoolSettings}
                  landscape={isLandscape}
                />
              )}

              <div className={`${isLandscape ? "mt-3 print:mt-0" : "mt-5"} flex items-start justify-between text-[14px]`}>
                <div>
                  <p>সূত্র: {extra.refNo}</p>
                  <p>শিক্ষার্থীর আইডি: {sid}</p>
                </div>
                <p>তারিখ: {extra.date} খ্রিষ্টাব্দ</p>
              </div>

              <div className={type === "testimonial" ? "mb-[43px] mt-1 print:mb-[11.4mm] print:mt-0" : type === "certificate" ? "mb-[48px] mt-1 print:mb-[12.7mm] print:mt-0" : isLandscape ? "mb-4 mt-1 print:mb-1 print:mt-0" : "mb-6 mt-2"}>
                <CertTitle title={title} landscape={isLandscape} />
              </div>

              <div className={`text-justify ${bodyCls}`}>
                {body}
              </div>

              <div className={`mt-auto flex items-end justify-between [break-inside:avoid] ${isLandscape ? (compact ? "pb-20 pt-4 print:pb-[26mm] print:pt-[4mm]" : "pb-24 pt-6 print:pb-[30mm] print:pt-[6mm]") : compact ? "pb-16 pt-6 print:pb-[18mm]" : "pb-40 pt-10 print:pb-[46mm]"}`}>
                <div className="text-center">
                  <div className="mb-1 flex h-12 w-48 items-end justify-center border-b border-slate-600">
                    {classTeacherSignature && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={classTeacherSignature} alt="শ্রেণি শিক্ষকের স্বাক্ষর" className="max-h-12 max-w-full object-contain [print-color-adjust:exact]" />
                    )}
                  </div>
                  <p className="font-bold">
                    {extra.prePrimaryTeacher || " "}
                  </p>
                  <p className="text-sm">শ্রেণি শিক্ষক</p>
                  <p className="text-sm">{schoolName}</p>
                </div>
                <HeadTeacherSignature
                  withPlace={type === "transfer" && schoolIsDefault}
                  name={extra.headTeacherName}
                  designation={extra.headTeacherDesignation}
                  schoolName={schoolName}
                  signature={headSignature}
                />
              </div>
            </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
