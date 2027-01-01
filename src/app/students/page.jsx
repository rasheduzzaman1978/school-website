import StudentsExplorer from "@/components/StudentsExplorer";
import { classLabel, normalizeGender } from "@/lib/classes";
import { getCurrentAcademicYear } from "@/lib/current-academic-year";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "শিক্ষার্থীবৃন্দ",
};

// প্রাক-প্রাথমিকের সংখ্যা প্রধান শিক্ষকের দেওয়া (২০২৬ শিক্ষাবর্ষ);
// এই শিক্ষার্থীরা student-info ডাটাবেজে নেই।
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

async function getClassStats(currentYear) {
  try {
    const apiUrl =
      process.env.SERVER_API_URL ||
      "https://goyhatta-gps-server.onrender.com";
    const res = await fetch(`${apiUrl}/student-info`, {
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) return { stats: [...prePrimaryStats, ...fallbackClassStats], statsByYear: null, year: currentYear };
    const students = await res.json();
    if (!Array.isArray(students) || students.length === 0) {
      return { stats: [...prePrimaryStats, ...fallbackClassStats], statsByYear: null, year: currentYear };
    }
    // পঞ্চম শ্রেণি সমাপ্ত ও অন্যত্র চলে গেছে বাদে বর্তমান শিক্ষার্থী
    const active = students.filter(
      (s) => !s.status || ACTIVE_STATUSES.includes(s.status)
    );
    if (active.length === 0) {
      return { stats: [...prePrimaryStats, ...fallbackClassStats], statsByYear: null, year: currentYear };
    }
    // প্রমোশনের পর সেটিংসে বর্তমান শিক্ষাবর্ষ বদলানোর আগেও সঠিক বছর দেখাও:
    // বর্তমান শিক্ষাবর্ষে শিক্ষার্থী থাকলে সেটি, নইলে সর্বশেষ শিক্ষাবর্ষ
    const years = [...new Set(active.map((s) => Number(s.academicYear || currentYear)))];
    const year = years.includes(currentYear) ? currentYear : Math.max(...years);
    const inYear = active.filter(
      (s) => Number(s.academicYear || currentYear) === year
    );
    const statsFor = (list) =>
      classOrder.map((cls) => {
        const inClass = list.filter((s) => classLabel(s.currentClass) === cls);
        const boys = inClass.filter((s) => normalizeGender(s.gender) === "ছেলে").length;
        const girls = inClass.filter((s) => normalizeGender(s.gender) === "মেয়ে").length;
        return { class: cls, boys, girls, total: inClass.length };
      });
    const stats = statsFor(inYear);
    // ড্রপডাউনের প্রতি শিক্ষাবর্ষের (২০২৬–২০৩০) পরিসংখ্যান
    const statsByYear = {};
    for (let y = 2026; y <= 2030; y++) {
      statsByYear[y] = statsFor(
        active.filter((s) => Number(s.academicYear || currentYear) === y)
      );
    }
    return { stats, statsByYear, year };
  } catch {
    return { stats: [...prePrimaryStats, ...fallbackClassStats], statsByYear: null, year: currentYear };
  }
}

export default async function StudentsPage() {
  const currentYear = await getCurrentAcademicYear();
  const { stats, statsByYear, year } = await getClassStats(currentYear);
  return (
    <StudentsExplorer stats={stats} statsByYear={statsByYear} currentYear={year} />
  );
}
