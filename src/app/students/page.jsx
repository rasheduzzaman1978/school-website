import StudentsExplorer from "@/components/StudentsExplorer";
import { classLabel, normalizeGender } from "@/lib/classes";
import { getCurrentAcademicYear } from "@/lib/current-academic-year";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "শিক্ষার্থীবৃন্দ | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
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

const classOrder = ["প্রথম", "দ্বিতীয়", "তৃতীয়", "চতুর্থ", "পঞ্চম"];

async function getClassStats(currentYear) {
  try {
    const apiUrl =
      process.env.SERVER_API_URL ||
      "https://goyhatta-gps-server.onrender.com";
    const res = await fetch(`${apiUrl}/student-info`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) return fallbackClassStats;
    const students = await res.json();
    if (!Array.isArray(students) || students.length === 0) {
      return fallbackClassStats;
    }

    const stats = classOrder.map((cls) => {
      const inClass = students.filter(
        (s) =>
          classLabel(s.currentClass) === cls &&
          (!s.status || ["active","promoted","repeat"].includes(s.status)) &&
          Number(s.academicYear || currentYear) === currentYear
      );
      const boys = inClass.filter(
        (s) => normalizeGender(s.gender) === "ছেলে"
      ).length;
      const girls = inClass.filter(
        (s) => normalizeGender(s.gender) === "মেয়ে"
      ).length;
      return { class: cls, boys, girls, total: inClass.length };
    });

    // ডাটা অস্বাভাবিক হলে যাচাই করা সংখ্যাই দেখাও
    if (stats.some((s) => s.total === 0)) return fallbackClassStats;
    return stats;
  } catch {
    return fallbackClassStats;
  }
}

export default async function StudentsPage() {
  const currentYear = await getCurrentAcademicYear();
  const classStats = await getClassStats(currentYear);
  return (
    <StudentsExplorer
      stats={[...prePrimaryStats, ...classStats]}
      currentYear={currentYear}
    />
  );
}
