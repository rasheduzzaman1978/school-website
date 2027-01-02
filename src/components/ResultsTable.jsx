"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertDialog, Button } from "@heroui/react";
import {
  FaEdit,
  FaEye,
  FaMedal,
  FaSearch,
  FaTrashAlt,
  FaTrophy,
} from "react-icons/fa";
import { SCHOOL_BANNER } from "@/lib/schoolBanner";
import { downloadElementAsPdf } from "@/lib/downloadPdf";

import {
  STUDENT_ID_TOO_LONG_MESSAGE,
  formatStudentId,
  isStudentIdTooLong,
  normalizeStudentId,
} from "@/lib/studentId";
import {
  CLASS_OPTIONS,
  classDisplayLabel,
  classLabel,
} from "@/lib/classes";
import { toastSuccess, toastError } from "@/lib/toast";
import { ButtonSpinner } from "@/components/Loader";
import { hasFailSubject, sanitizeDigits } from "@/lib/marks";
import { useCurrentAcademicYear } from "@/lib/useCurrentAcademicYear";
import { mobileMatchesQuery } from "@/lib/mobile";
import {
  RESULT_EXAMS,
  isResultPublished,
  resultPublishMessage,
} from "@/lib/result-exams";

const toBengaliNumber = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  return String(value).replace(/\d/g, (digit) => "০১২৩৪৫৬৭৮৯"[digit]);
};

const uniqueValues = (results, key) =>
  [...new Set(results.map((result) => result[key]).filter(Boolean))];

// আইডি সার্চ সহজ করতে: বাংলা সংখ্যা → ইংরেজি, শাখা ক → k, খ → kh, হাইফেন/স্পেস বাদ
const normalizeSearch = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[০-৯]/g, (digit) => "০১২৩৪৫৬৭৮৯".indexOf(digit))
    .replace(/খ/g, "kh")
    .replace(/ক/g, "k")
    .replace(/[-\s]/g, "");

// রোল মিল: বাংলা/ইংরেজি সংখ্যা এক করে, হুবহু (exact) মিল
const normalizeRoll = (value) => {
  const digits = String(value ?? "")
    .replace(/[০-৯]/g, (digit) => "০১২৩৪৫৬৭৮৯".indexOf(digit))
    .replace(/\D/g, "");
  return digits === "" ? "" : String(Number(digits));
};

const avatarColors = [
  "from-blue-500 to-indigo-600",
  "from-green-500 to-emerald-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-purple-500 to-violet-600",
  "from-cyan-500 to-sky-600",
];

const positionBadge = (position) => {
  const rank = Number(position);
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return null;
};

export default function ResultsTable({
  results = [],
  deleteResultAction,
  publishEntries = {},
  canSeeUnpublished = false,
}) {
  const [search, setSearch] = useState("");
  // শিক্ষক/Admin লগইনে অভিভাবকের মোবাইল দিয়ে সার্চ (পাবলিক পেজে নয়)
  const [mobileByStudentId, setMobileByStudentId] = useState({});
  useEffect(() => {
    if (!canSeeUnpublished) return;
    let cancelled = false;
    fetch("/api/student-info", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const list = Array.isArray(data) ? data : data.students || data.data || [];
        const map = {};
        for (const s of list) {
          if (s.studentId) map[String(s.studentId)] = [s.fatherMobile, s.motherMobile];
        }
        setMobileByStudentId(map);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [canSeeUnpublished]);
  const [rollSearch, setRollSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState("সব শ্রেণি");
  const [selectedSection, setSelectedSection] = useState("সব শাখা");
  const [selectedExam, setSelectedExam] = useState("সব পরীক্ষা");
  const currentYear = useCurrentAcademicYear();
  const [selectedYear, setSelectedYear] = useState(null); // null = বর্তমান শিক্ষাবর্ষ
  const effectiveYear = selectedYear ?? String(currentYear);
  const [sortBy, setSortBy] = useState("position");
  const [deletingId, setDeletingId] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const printRef = useRef(null);

  // শ্রেণির ড্রপডাউনে সব শ্রেণি (প্রাক-প্রাথমিকসহ) থাকবে
  const classes = CLASS_OPTIONS;
  const sections = useMemo(() => uniqueValues(results, "section"), [results]);
  const exams = useMemo(
    () => [
      ...new Set([
        ...RESULT_EXAMS.map((e) => e.value),
        ...uniqueValues(results, "examName"),
      ]),
    ],
    [results]
  );
  // বাছা শিক্ষাবর্ষে অপ্রকাশিত পরীক্ষা (শিক্ষক/Admin ছাড়া সবার জন্য বার্তা)
  const unpublishedExams =
    !canSeeUnpublished && effectiveYear !== "সব শিক্ষাবর্ষ"
      ? RESULT_EXAMS.filter(
          (e) => !isResultPublished(effectiveYear, e.value, publishEntries)
        )
      : [];
  // শিক্ষাবর্ষের অপশন নির্দিষ্ট: ২০২৬–২০৩০ (তথ্যে অন্য বছর থাকলে তাও যোগ হবে)
  const years = useMemo(() => {
    const fixed = [2026, 2027, 2028, 2029, 2030];
    const extra = uniqueValues(results, "academicYear")
      .map(Number)
      .filter((y) => Number.isInteger(y) && !fixed.includes(y));
    return [...fixed, ...extra].sort((a, b) => a - b);
  }, [results]);

  const filteredResults = useMemo(() => {
    const query = search.trim().toLowerCase();
    const normalizedQuery = normalizeSearch(search);

    // শর্টহ্যান্ড আইডি (যেমন: ২২১ / 221 / ২২০০০১) → canonical আইডির হুবহু মিল
    const searchId = normalizeStudentId(search);

    const filtered = results.filter((result) => {
      const mobiles = mobileByStudentId[String(result.studentId)] || [];
      const matchesSearch =
        !query ||
        String(result.name || "").toLowerCase().includes(query) ||
        (canSeeUnpublished &&
          mobiles.some((m) => mobileMatchesQuery(m, search))) ||
        (searchId
          ? searchId === normalizeStudentId(result.studentId)
          : String(result.studentId || "").toLowerCase().includes(query) ||
            (normalizedQuery &&
              normalizeSearch(result.studentId).includes(normalizedQuery)));

      const normalizedRollQuery = normalizeRoll(rollSearch);
      const matchesRoll =
        !normalizedRollQuery ||
        normalizeRoll(result.roll) === normalizedRollQuery;

      const matchesClass =
        selectedClass === "সব শ্রেণি" ||
        classLabel(result.className) === selectedClass;
      const matchesSection =
        selectedSection === "সব শাখা" || result.section === selectedSection;
      const matchesExam =
        selectedExam === "সব পরীক্ষা" || result.examName === selectedExam;
      const matchesYear =
        effectiveYear === "সব শিক্ষাবর্ষ" ||
        String(result.academicYear) === String(effectiveYear);

      return (
        matchesSearch &&
        matchesRoll &&
        matchesClass &&
        matchesSection &&
        matchesExam &&
        matchesYear
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "total") return Number(b.total || 0) - Number(a.total || 0);
      if (sortBy === "name")
        return String(a.name || "").localeCompare(String(b.name || ""), "bn");
      return Number(a.position || 9999) - Number(b.position || 9999);
    });
  }, [
    results,
    mobileByStudentId,
    canSeeUnpublished,
    search,
    rollSearch,
    selectedClass,
    selectedSection,
    selectedExam,
    effectiveYear,
    sortBy,
  ]);

  const searchIdTooLong = isStudentIdTooLong(search);

  useEffect(() => {
    setPage(1);
  }, [search, rollSearch, selectedClass, selectedSection, selectedExam, selectedYear, sortBy, pageSize]);

  const totalPages = pageSize === "all" ? 1 : Math.max(1, Math.ceil(filteredResults.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedResults =
    pageSize === "all"
      ? filteredResults
      : filteredResults.slice((safePage - 1) * pageSize, safePage * pageSize);
  const pageNumbers = useMemo(() => {
    const nums = [];
    const start = Math.max(1, Math.min(safePage - 2, totalPages - 4));
    for (let i = start; i <= Math.min(totalPages, start + 4); i++) nums.push(i);
    return nums;
  }, [safePage, totalPages]);

  const printTitle = [
    selectedExam !== "সব পরীক্ষা" ? selectedExam : "সব পরীক্ষা",
    selectedClass !== "সব শ্রেণি" ? classDisplayLabel(selectedClass) : "সব শ্রেণি",
    selectedSection !== "সব শাখা" ? (selectedSection === "প্রযোজ্য নয়" ? selectedSection : `শাখা ${selectedSection}`) : "সব শাখা",
    effectiveYear !== "সব শিক্ষাবর্ষ" ? `শিক্ষাবর্ষ ${toBengaliNumber(effectiveYear)}` : "সব শিক্ষাবর্ষ",
  ].join(" • ");

  const handleDownloadPdf = async () => {
    if (downloadingPdf || filteredResults.length === 0) return;
    setDownloadingPdf(true);
    try {
      await downloadElementAsPdf(printRef.current, {
        filename: "results.pdf",
        orientation: "landscape",
        width: 1123,
      });
      toastSuccess("ফলাফলের PDF ডাউনলোড হয়েছে।");
    } catch (e) {
      toastError(`PDF তৈরি করা যায়নি। ${e?.message || "আবার চেষ্টা করুন।"}`);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDelete = async (result) => {
    if (deletingId) return;
    setDeletingId(result._id);
    try {
      const res = await deleteResultAction(result._id);
      if (res && res.success === false) {
        toastError(res.message || "ফলাফল মুছে ফেলা যায়নি।");
      } else {
        toastSuccess(`“${result.name}”-এর ফলাফল মুছে ফেলা হয়েছে।`);
      }
    } catch {
      toastError("ফলাফল মুছে ফেলা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setDeletingId(null);
    }
  };

  const selectClassName =
    "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 dark:border-slate-600 dark:bg-slate-900 dark:text-white";

  const renderActions = (result) => (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={`/results/${result._id}`}
        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
      >
        <FaEye />
        বিস্তারিত
      </Link>

      <Link
        href={`/results/${result._id}/edit`}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:text-sky-300"
      >
        <FaEdit />
        এডিট
      </Link>

      <AlertDialog>
        <Button
          variant="danger"
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold"
        >
          <FaTrashAlt />
          মুছুন
        </Button>
        <AlertDialog.Backdrop>
          <AlertDialog.Container>
            <AlertDialog.Dialog className="sm:max-w-[400px]">
              <AlertDialog.CloseTrigger
                aria-label="বন্ধ করুন"
                className="absolute right-4 top-4 z-10"
              />
              <AlertDialog.Header>
                <AlertDialog.Icon status="danger" />
                <AlertDialog.Heading>
                  ফলাফল স্থায়ীভাবে মুছে ফেলতে চান?
                </AlertDialog.Heading>
              </AlertDialog.Header>
              <AlertDialog.Body>
                <p>
                  এটি স্থায়ীভাবে মুছে ফেলবে <strong>{result.name}</strong>{" "}
                  এবং এর সব তথ্য। এই কাজটি পরে আর ফিরিয়ে আনা যাবে না।
                </p>
              </AlertDialog.Body>
              <AlertDialog.Footer>
                <Button slot="close" variant="tertiary">
                  বাতিল করুন
                </Button>
                <Button
                  slot="close"
                  onClick={() => handleDelete(result)}
                  variant="danger"
                >
                  {deletingId === result._id ? (
                    <ButtonSpinner label="মোছা হচ্ছে…" />
                  ) : (
                    "মুছে ফেলুন"
                  )}
                </Button>
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </AlertDialog>
    </div>
  );

  return (
    <div>
      {/* Search and filters */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-[#04122d] md:p-6">
        <p className="mb-3 text-sm font-medium text-slate-600 dark:text-slate-300">
          শুধু আইডি দিয়ে খুঁজুন (যেমন: ২০২২০০০১, শর্টহ্যান্ড ২২১-ও চলবে),
          অথবা রোল + শাখা + শ্রেণি + শিক্ষাবর্ষ + পরীক্ষার নাম একসঙ্গে
          দিয়ে খুঁজুন।
        </p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="relative block sm:col-span-2">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              নাম / শিক্ষার্থী আইডি
            </span>
            <FaSearch className="pointer-events-none absolute bottom-3.5 left-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={canSeeUnpublished ? "নাম, আইডি বা অভিভাবকের মোবাইল দিয়ে খুঁজুন..." : "নাম বা আইডি দিয়ে খুঁজুন (যেমন: ২২১ বা ২০২২০০০১)..."}
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-11 pr-4 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              রোল
            </span>
            <input
              type="search"
              inputMode="numeric"
              value={rollSearch}
              onChange={(event) => setRollSearch(sanitizeDigits(event.target.value))}
              placeholder="রোল লিখুন (যেমন: ৫)"
              aria-label="রোল দিয়ে খুঁজুন"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              শ্রেণি
            </span>
          <select
            aria-label="শ্রেণি বেছে নিন"
            value={selectedClass}
            onChange={(event) => setSelectedClass(event.target.value)}
            className={selectClassName}
          >
            <option>সব শ্রেণি</option>
            {classes.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              শাখা
            </span>
            <select
              aria-label="শাখা বেছে নিন"
              value={selectedSection}
              onChange={(event) => setSelectedSection(event.target.value)}
              className={selectClassName}
            >
              <option>সব শাখা</option>
              {sections.map((section) => (
                <option key={section} value={section}>
                  {section === "প্রযোজ্য নয়" ? section : `শাখা ${section}`}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              পরীক্ষার নাম
            </span>
          <select
            aria-label="পরীক্ষা বেছে নিন"
            value={selectedExam}
            onChange={(event) => setSelectedExam(event.target.value)}
            className={selectClassName}
          >
            <option>সব পরীক্ষা</option>
            {exams.map((exam) => (
              <option key={exam} value={exam}>
                {exam}
              </option>
            ))}
          </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              শিক্ষাবর্ষ
            </span>
          <select
            aria-label="শিক্ষাবর্ষ বেছে নিন"
            value={effectiveYear}
            onChange={(event) => setSelectedYear(event.target.value)}
            className={selectClassName}
          >
            {years.map((year) => (
              <option key={year} value={year}>
                {toBengaliNumber(year)}
              </option>
            ))}
            <option>সব শিক্ষাবর্ষ</option>
          </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              সাজানো
            </span>
          <select
            aria-label="সাজানোর ধরন বেছে নিন"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className={selectClassName}
          >
            <option value="position">মেধাক্রম অনুযায়ী</option>
            <option value="total">মোট নম্বর অনুযায়ী</option>
            <option value="name">নাম অনুযায়ী</option>
          </select>
          </label>
        </div>

        <p className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
          <FaTrophy className="text-amber-500" />
          মোট {toBengaliNumber(results.length)}টি ফলাফলের মধ্যে{" "}
          {toBengaliNumber(filteredResults.length)}টি দেখানো হচ্ছে
        </p>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              প্রতি পৃষ্ঠায়
            </span>
            <select
              aria-label="প্রতি পৃষ্ঠায় কতটি"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value === "all" ? "all" : Number(e.target.value))}
              className={selectClassName}
            >
              <option value={10}>১০</option>
              <option value={20}>২০</option>
              <option value={50}>৫০</option>
              <option value={100}>১০০</option>
              <option value="all">সব</option>
            </select>
          </label>
          <button
            onClick={() => window.print()}
            disabled={filteredResults.length === 0}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            🖨️ প্রিন্ট করুন
          </button>
          <button
            onClick={handleDownloadPdf}
            disabled={downloadingPdf || filteredResults.length === 0}
            className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800 disabled:opacity-50"
          >
            {downloadingPdf ? <ButtonSpinner label="PDF তৈরি হচ্ছে…" /> : "⬇️ PDF ডাউনলোড"}
          </button>
        </div>
      </div>

      {unpublishedExams.length > 0 && (
        <div className="mt-6 grid gap-2 print:hidden">
          {unpublishedExams.map((exam) => (
            <p
              key={exam.value}
              className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-center font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
            >
              {exam.label} ({toBengaliNumber(effectiveYear)}):{" "}
              {resultPublishMessage(effectiveYear, exam.value, publishEntries)}
            </p>
          ))}
        </div>
      )}

      {/* Empty state */}
      {filteredResults.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-600 dark:bg-[#04122d]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-3xl text-blue-600 dark:bg-blue-900/30 dark:text-sky-300">
            <FaSearch />
          </div>
          {searchIdTooLong ? (
            <>
              <h3 className="mt-5 text-xl font-extrabold text-red-600 dark:text-red-400">
                {STUDENT_ID_TOO_LONG_MESSAGE}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-slate-600 dark:text-slate-300">
                শর্টহ্যান্ডেও খোঁজা যাবে, যেমন: ২২১ লিখলেই ২০২২০০০১-এর
                ফলাফল আসবে।
              </p>
            </>
          ) : (
            <>
              <h3 className="mt-5 text-xl font-extrabold text-slate-900 dark:text-white">
                {effectiveYear === "সব শিক্ষাবর্ষ"
                  ? "কোনো ফলাফল পাওয়া যায়নি"
                  : `${toBengaliNumber(effectiveYear)} শিক্ষাবর্ষে ${selectedExam === "সব পরীক্ষা" ? "" : `${selectedExam} পরীক্ষার `}কোনো ফলাফল এখনো প্রকাশিত হয়নি।`}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-slate-600 dark:text-slate-300">
                অন্য শিক্ষাবর্ষ বা ফিল্টার বদলে আবার চেষ্টা করুন।
              </p>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Mobile cards */}
          <div className="mt-6 grid gap-4 md:hidden">
            {pagedResults.map((result, index) => (
              <article
                key={result._id}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-[#04122d]"
              >
                <div className="flex items-start gap-4">
                  <span
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-2xl font-extrabold text-white shadow-md ${
                      avatarColors[index % avatarColors.length]
                    }`}
                  >
                    {String(result.name || "?").charAt(0)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-lg font-extrabold text-slate-900 dark:text-white">
                      {positionBadge(result.position)}{" "}
                      {result.name || "নাম নেই"}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      আইডি: {formatStudentId(result.studentId) || "—"} · রোল:{" "}
                      {toBengaliNumber(result.roll)} ·{" "}
                      {classDisplayLabel(result.className) || "—"} · শাখা {result.section && result.section !== "প্রযোজ্য নয়" ? result.section : "—"}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {result.examName || "—"} ·{" "}
                      {toBengaliNumber(result.academicYear)}
                      {result.published === false && (
                        <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700 dark:bg-red-900/40 dark:text-red-200">
                          🔒 অপ্রকাশিত
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-blue-50 p-3 text-center dark:bg-blue-950/50">
                    <p className="text-xs font-semibold text-blue-600 dark:text-sky-300">
                      মোট নম্বর
                    </p>
                    <p
                      className={`mt-1 text-2xl font-extrabold ${
                        hasFailSubject(result)
                          ? "text-red-600 dark:text-red-400"
                          : "text-slate-900 dark:text-white"
                      }`}
                      title={
                        hasFailSubject(result)
                          ? "কোনো বিষয়ে ৩৩-এর কম নম্বর আছে"
                          : undefined
                      }
                    >
                      {toBengaliNumber(result.total)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-amber-50 p-3 text-center dark:bg-amber-950/40">
                    <p className="flex items-center justify-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                      <FaMedal />
                      মেধাক্রম
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                      {toBengaliNumber(result.position)}
                    </p>
                  </div>
                </div>

                <div className="mt-5">{renderActions(result)}</div>
              </article>
            ))}
          </div>

          {/* Desktop table */}
          <div className="mt-6 hidden overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-[#04122d] md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead>
                  <tr className="bg-gradient-to-r from-blue-700 to-green-600 text-white">
                    <th className="px-5 py-4 font-bold">শিক্ষার্থী</th>
                    <th className="px-4 py-4 text-center font-bold">রোল</th>
                    <th className="px-4 py-4 font-bold">শ্রেণি ও শাখা</th>
                    <th className="px-4 py-4 font-bold">পরীক্ষা</th>
                    <th className="px-4 py-4 text-center font-bold">
                      মোট নম্বর
                    </th>
                    <th className="px-4 py-4 text-center font-bold">
                      মেধাক্রম
                    </th>
                    <th className="px-5 py-4 font-bold">কার্যক্রম</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pagedResults.map((result, index) => (
                    <tr
                      key={result._id}
                      className="transition hover:bg-blue-50/70 dark:hover:bg-slate-900/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-lg font-extrabold text-white ${
                              avatarColors[index % avatarColors.length]
                            }`}
                          >
                            {String(result.name || "?").charAt(0)}
                          </span>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">
                              {positionBadge(result.position)}{" "}
                              {result.name || "নাম নেই"}
                            </p>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                              আইডি: {formatStudentId(result.studentId) || "—"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-center font-bold text-slate-700 dark:text-slate-200">
                        {toBengaliNumber(result.roll)}
                      </td>

                      <td className="px-4 py-4 text-slate-700 dark:text-slate-200">
                        {classDisplayLabel(result.className) || "—"}
                        <span className="block text-sm text-slate-500 dark:text-slate-400">
                          শাখা: {result.section && result.section !== "প্রযোজ্য নয়" ? result.section : "—"}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-slate-700 dark:text-slate-200">
                        {result.examName || "—"}
                        {result.published === false && (
                          <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700 dark:bg-red-900/40 dark:text-red-200">
                            🔒 অপ্রকাশিত
                          </span>
                        )}
                        <span className="block text-sm text-slate-500 dark:text-slate-400">
                          শিক্ষাবর্ষ: {toBengaliNumber(result.academicYear)}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-center">
                        <span
                          className={`inline-flex min-w-14 justify-center rounded-full px-3 py-1.5 text-lg font-extrabold ${
                            hasFailSubject(result)
                              ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                              : "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-sky-300"
                          }`}
                          title={
                            hasFailSubject(result)
                              ? "কোনো বিষয়ে ৩৩-এর কম নম্বর আছে"
                              : undefined
                          }
                        >
                          {toBengaliNumber(result.total)}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-center">
                        <span className="inline-flex min-w-14 justify-center rounded-full bg-amber-100 px-3 py-1.5 text-lg font-extrabold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                          {toBengaliNumber(result.position)}
                        </span>
                      </td>

                      <td className="px-5 py-4">{renderActions(result)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 print:hidden">
            <button
              onClick={() => setPage(Math.max(1, safePage - 1))}
              disabled={safePage <= 1}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            >
              ← আগের
            </button>
            {pageNumbers.map((n) => (
              <button
                key={n}
                onClick={() => setPage(n)}
                className={`min-w-10 rounded-lg px-3 py-2 text-sm font-bold transition ${
                  n === safePage
                    ? "bg-green-700 text-white"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                }`}
              >
                {toBengaliNumber(n)}
              </button>
            ))}
            <button
              onClick={() => setPage(Math.min(totalPages, safePage + 1))}
              disabled={safePage >= totalPages}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            >
              পরের →
            </button>
            <span className="w-full text-center text-sm text-slate-500 dark:text-slate-400 sm:w-auto">
              পৃষ্ঠা {toBengaliNumber(safePage)} / {toBengaliNumber(totalPages)}
            </span>
          </div>
        </>
      )}

      {/* Print / PDF area: current filtered list, school header, A4 landscape */}
      <div ref={printRef} className="results-print hidden print:block" style={{ fontFamily: "inherit" }}>
        <div style={{ textAlign: "center", padding: "8mm 10mm 0" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={SCHOOL_BANNER} alt="গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়" style={{ width: "100%", maxWidth: "820px", display: "block", margin: "0 auto", background: "#ffffff", printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }} />
          <div style={{ borderTop: "3px solid #166534", marginTop: "8px" }} />
          <h2 style={{ fontSize: "17px", fontWeight: 700, margin: "10px 0 2px" }}>
            ফলাফলের তালিকা — {printTitle}
          </h2>
          <p style={{ fontSize: "12px", margin: "0 0 8px" }}>
            মোট {toBengaliNumber(filteredResults.length)}টি ফলাফল
          </p>
        </div>
        <div style={{ padding: "0 10mm 8mm" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
            <thead style={{ display: "table-header-group" }}>
              <tr>
                {["আইডি", "নাম", "শ্রেণি", "শাখা", "রোল", "পরীক্ষা", "শিক্ষাবর্ষ", "মোট", "মেধাক্রম"].map((h) => (
                  <th key={h} style={{ border: "1px solid #94a3b8", background: "#f1f5f9", padding: "4px 6px", textAlign: "center" }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredResults.map((result) => (
                <tr key={result._id} style={{ breakInside: "avoid" }}>
                  <td style={{ border: "1px solid #94a3b8", padding: "3px 6px", textAlign: "center" }}>{formatStudentId(result.studentId) || "—"}</td>
                  <td style={{ border: "1px solid #94a3b8", padding: "3px 6px" }}>{result.name || "—"}</td>
                  <td style={{ border: "1px solid #94a3b8", padding: "3px 6px", textAlign: "center" }}>{classDisplayLabel(result.className) || "—"}</td>
                  <td style={{ border: "1px solid #94a3b8", padding: "3px 6px", textAlign: "center" }}>{result.section && result.section !== "প্রযোজ্য নয়" ? result.section : "—"}</td>
                  <td style={{ border: "1px solid #94a3b8", padding: "3px 6px", textAlign: "center" }}>{toBengaliNumber(result.roll)}</td>
                  <td style={{ border: "1px solid #94a3b8", padding: "3px 6px", textAlign: "center" }}>{result.examName || "—"}</td>
                  <td style={{ border: "1px solid #94a3b8", padding: "3px 6px", textAlign: "center" }}>{toBengaliNumber(result.academicYear)}</td>
                  <td style={{ border: "1px solid #94a3b8", padding: "3px 6px", textAlign: "center", fontWeight: 700, color: hasFailSubject(result) ? "#dc2626" : undefined }}>{toBengaliNumber(result.total)}</td>
                  <td style={{ border: "1px solid #94a3b8", padding: "3px 6px", textAlign: "center", fontWeight: 700 }}>{toBengaliNumber(result.position)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        @page { size: A4 landscape; margin: 0; }
        @media print {
          body * { visibility: hidden; }
          .results-print, .results-print * { visibility: visible; }
          .results-print {
            display: block !important;
            position: absolute;
            left: 0; top: 0;
            width: 100%;
            background: white !important;
            color: black !important;
          }
        }
      `}</style>
    </div>
  );
}
