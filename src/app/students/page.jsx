import StudentsExplorer from "@/components/StudentsExplorer";
import PerfectAttendanceCard from "@/components/PerfectAttendanceCard";
import { classLabel, normalizeGender } from "@/lib/classes";
import { getCurrentAcademicYear } from "@/lib/current-academic-year";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "শিক্ষার্থীবৃন্দ",
};

// প্রাক-প্রাথমিকের সংখ্যা প্রধান শিক্ষকের দেওয়া (২০২৬ শিক্ষাবর্ষ);
// year-stats পাওয়া না গেলে fallback হিসেবে ব্যবহৃত হয়।
const prePrimaryStats = [
  { class: "প্রাক-প্রাথমিক ৪+", boys: 11, girls: 13, total: 24 },
  { class: "প্রাক-প্রাথমিক ৫+", boys: 18, girls: 21, total: 39 },
];

// student-info থেকে যাচাই করা ২০২৬ সালের সংখ্যা (fetch ব্যর্থ হলে fallback)
const fallbackClassStats = [
  { class: "প্রথম", boys: 26, girls: 30, total: 56 },
  { class: "দ্বিতীয়", boys: 21, girls: 42, total: 63 },
  { class: "তৃতীয়", boys: 62, girls: 39, total: 101 },
  { class: "চতুর্থ", boys: 66, girls: 49, total: 115 },
  { class: "পঞ্চম", boys: 54, girls: 52, total: 106 },
];

const classOrder = ["প্রাক-প্রাথমিক ৪+", "প্রাক-প্রাথমিক ৫+", "প্রথম", "দ্বিতীয়", "তৃতীয়", "চতুর্থ", "পঞ্চম"];
const ACTIVE_STATUSES = ["active", "promoted", "repeat"];
const FIRST_YEAR = 2026;
const LAST_YEAR = 2030;

const emptyStats = () =>
  classOrder.map((cls) => ({ class: cls, boys: 0, girls: 0, total: 0 }));

// backend-এর year-stats (student-year-history থেকে) —
// প্রমোশনের পরও আগের শিক্ষাবর্ষের (যেমন ২০২৬-এর ৫০৪ জন)
// শ্রেণিভিত্তিক সংখ্যা ঠিক থাকে; পঞ্চম শ্রেণি সমাপ্ত ও
// অন্যত্র চলে গেছে বাদে বর্তমান শিক্ষার্থীই ধরা হয়।
async function getYearStats(apiUrl) {
  const res = await fetch(
    `${apiUrl}/student-info/year-stats?from=${FIRST_YEAR}&to=${LAST_YEAR}`,
    { cache: "no-store", signal: AbortSignal.timeout(20000) }
  );
  if (!res.ok) return null;
  const data = await res.json();
  if (!data?.statsByYear) return null;
  const statsByYear = {};
  for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) {
    const rows = data.statsByYear[y] || data.statsByYear[String(y)];
    if (!Array.isArray(rows)) {
      statsByYear[y] = emptyStats();
      continue;
    }
    const byClass = new Map(rows.map((r) => [classLabel(r.class), r]));
    statsByYear[y] = classOrder.map((cls) => {
      const row = byClass.get(cls);
      return {
        class: cls,
        boys: Number(row?.boys) || 0,
        girls: Number(row?.girls) || 0,
        total: Number(row?.total) || 0,
      };
    });
  }
  return statsByYear;
}

async function getClassStats(currentYear) {
  const fallback = {
    stats: [...prePrimaryStats, ...fallbackClassStats],
    statsByYear: null,
    year: currentYear,
  };
  try {
    const apiUrl =
      process.env.SERVER_API_URL ||
      "https://goyhatta-gps-server.onrender.com";

    const statsByYear = await getYearStats(apiUrl).catch(() => null);
    if (statsByYear) {
      const totalOf = (y) =>
        (statsByYear[y] || []).reduce((sum, s) => sum + s.total, 0);
      // প্রমোশনের পর সেটিংসে বর্তমান শিক্ষাবর্ষ বদলানোর আগেও সঠিক বছর দেখাও:
      // বর্তমান শিক্ষাবর্ষে শিক্ষার্থী থাকলে সেটি, নইলে সর্বশেষ শিক্ষাবর্ষ
      const yearsWithStudents = Object.keys(statsByYear)
        .map(Number)
        .filter((y) => totalOf(y) > 0);
      if (yearsWithStudents.length > 0) {
        const year = yearsWithStudents.includes(currentYear)
          ? currentYear
          : Math.max(...yearsWithStudents);
        return { stats: statsByYear[year], statsByYear, year };
      }
    }

    // year-stats না পেলে আগের পদ্ধতি: student-info-এর বর্তমান অবস্থা
    const res = await fetch(`${apiUrl}/student-info`, {
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) return fallback;
    const students = await res.json();
    if (!Array.isArray(students) || students.length === 0) return fallback;
    const active = students.filter(
      (s) => !s.status || ACTIVE_STATUSES.includes(s.status)
    );
    if (active.length === 0) return fallback;
    const years = [...new Set(active.map((s) => Number(s.academicYear || currentYear)))];
    const year = years.includes(currentYear) ? currentYear : Math.max(...years);
    const statsFor = (list) =>
      classOrder.map((cls) => {
        const inClass = list.filter((s) => classLabel(s.currentClass) === cls);
        const boys = inClass.filter((s) => normalizeGender(s.gender) === "ছেলে").length;
        const girls = inClass.filter((s) => normalizeGender(s.gender) === "মেয়ে").length;
        return { class: cls, boys, girls, total: inClass.length };
      });
    const byYear = {};
    for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) {
      byYear[y] = statsFor(
        active.filter((s) => Number(s.academicYear || currentYear) === y)
      );
    }
    return { stats: byYear[year] || statsFor(active), statsByYear: byYear, year };
  } catch {
    return fallback;
  }
}

export default async function StudentsPage() {
  const currentYear = await getCurrentAcademicYear();
  const { stats, statsByYear, year } = await getClassStats(currentYear);
  return (
    <>
      <PerfectAttendanceCard />
      <StudentsExplorer stats={stats} statsByYear={statsByYear} currentYear={year} />
    </>
  );
}
