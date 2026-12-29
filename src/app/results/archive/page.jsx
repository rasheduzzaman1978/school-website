import InfoPage, { OLD_SITE } from "@/components/InfoPage";
import { FaFilePdf } from "react-icons/fa";

export const metadata = {
  title: "ফলাফলের PDF আর্কাইভ | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

const pdfs = [
  { label: "১ম শ্রেণির ফলাফল ২০২৬", file: "Class 1 Result 2026.pdf" },
  { label: "২য় শ্রেণির ফলাফল ২০২৬", file: "Class 2 Result 2026.pdf" },
  { label: "৩য় শ্রেণির ফলাফল ২০২৬", file: "Class 3 Result 2026.pdf" },
  { label: "৪র্থ শ্রেণির ফলাফল ২০২৬", file: "Class 4 Result 2026.pdf" },
  { label: "৫ম শ্রেণির ফলাফল ২০২৬", file: "Class 5 Result 2026.pdf" },
  { label: "৫ম শ্রেণির চূড়ান্ত ফলাফল ২০২৫", file: "Class Five Final 2025.pdf" },
  { label: "৫ম শ্রেণির চূড়ান্ত ফলাফল ২০২৬", file: "Class Five Final 2026.pdf" },
  { label: "১ম শ্রেণির চূড়ান্ত ফলাফল ২০২৫", file: "Class One Final 2025.pdf" },
  { label: "৩য় শ্রেণির চূড়ান্ত ফলাফল ২০২৫", file: "Class Three Final 2025.pdf" },
  { label: "২য় শ্রেণির চূড়ান্ত ফলাফল ২০২৫", file: "Class Two Final 2025.pdf" },
  { label: "৪র্থ শ্রেণির চূড়ান্ত ফলাফল ২০২৫", file: "Class four Final 2025.pdf" },
  { label: "৪র্থ শ্রেণির চূড়ান্ত ফলাফল ২০২৬", file: "Class four Final 2026.pdf" },
  { label: "২য় শ্রেণির ফলাফল ২০২৫", file: "Result c 2 2025.pdf" },
  { label: "ফলাফল ২০২২", file: "Result-2022.pdf" },
  { label: "১ম শ্রেণি ২য় প্রান্তিক ২০২৫", file: "c1-2nd-term-2025.pdf" },
  { label: "২য় শ্রেণি ২য় প্রান্তিক ২০২৫", file: "c2-2nd-term-2025.pdf" },
  { label: "৩য় শ্রেণি ২য় প্রান্তিক ২০২৫", file: "c3-2nd-term-2025.pdf" },
  { label: "৪র্থ শ্রেণি ২য় প্রান্তিক ২০২৫", file: "c4-2nd-term-2025.pdf" },
  { label: "৫ম শ্রেণি ২য় প্রান্তিক ২০২৫", file: "c5-2nd-term-2025.pdf" },
  { label: "১ম শ্রেণির ফলাফল ২০২৫", file: "result-c1-2025.pdf" },
  { label: "৩য় শ্রেণির ফলাফল ২০২৫", file: "result-c3-2025.pdf" },
  { label: "৪র্থ শ্রেণির ফলাফল ২০২৫", file: "result-c4-2025.pdf" },
  { label: "৫ম শ্রেণির ফলাফল ২০২৫", file: "result-c5-2025.pdf" },
  { label: "৫ম শ্রেণির ফলাফল", file: "result-c5.pdf" },
];

export default function ResultsArchivePage() {
  return (
    <InfoPage
      title="ফলাফলের PDF আর্কাইভ"
      subtitle="বিভিন্ন শিক্ষাবর্ষের শ্রেণিভিত্তিক ফলাফলের PDF ফাইলসমূহ"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {pdfs.map((pdf) => (
          <a
            key={pdf.file}
            href={`${OLD_SITE}/results-pdf/${encodeURIComponent(pdf.file)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-700 dark:bg-[#04122d]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-100 text-lg text-red-600 dark:bg-red-900/30 dark:text-red-300">
              <FaFilePdf />
            </span>
            <span>
              <span className="block font-bold text-slate-800 group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-sky-300">
                {pdf.label}
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                {pdf.file}
              </span>
            </span>
          </a>
        ))}
      </div>
    </InfoPage>
  );
}
