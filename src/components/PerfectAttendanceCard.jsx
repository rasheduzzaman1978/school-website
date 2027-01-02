"use client";

import { useEffect, useState } from "react";
import { toBengaliDigits } from "@/lib/studentId";

const MONTHS = [
  "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
];

// আগের মাসের সব কর্মদিবসে উপস্থিত শিক্ষার্থীদের প্রকাশ্য অভিনন্দন কার্ড।
// ছবি দেখানো হয় না (গোপনীয়তা) — শুধু নাম, শ্রেণি ও শাখা।
export default function PerfectAttendanceCard() {
  const [data, setData] = useState(null);
  useEffect(() => {
    fetch("/api/perfect-attendance", { cache: "no-store" })
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData(null));
  }, []);

  const students = data?.students || [];
  if (!data?.show || !students.length) return null;
  const [y, m] = String(data.month || "").split("-").map(Number);
  const monthLabel = m ? `${MONTHS[m - 1]} ${toBengaliDigits(y)}` : "";

  return (
    <section
      aria-label="সব কর্মদিবসে উপস্থিত শিক্ষার্থীদের অভিনন্দন"
      className="mx-auto my-6 w-full max-w-6xl px-3 sm:px-5"
    >
      <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300 bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-600 p-6 text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-amber-300/20" />
        <div className="relative text-center">
          <div className="text-5xl" aria-hidden="true">🏆</div>
          <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            অভিনন্দন, কৃতী শিক্ষার্থীবৃন্দ!
          </h2>
          <p className="mx-auto mt-2 max-w-2xl leading-relaxed text-emerald-50">
            {monthLabel} মাসের সব কর্মদিবসে (
            {toBengaliDigits(data.workingDays)} দিন) বিদ্যালয়ে উপস্থিত থাকার
            জন্য {toBengaliDigits(students.length)} জন শিক্ষার্থীকে আন্তরিক
            অভিনন্দন।
          </p>
        </div>
        <ul className="relative mt-6 grid max-h-[28rem] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {students.map((s, i) => (
            <li
              key={`${s.name}-${s.className}-${s.section}-${i}`}
              className="flex items-center gap-3 rounded-2xl bg-white/95 px-4 py-3 text-slate-800 shadow"
            >
              <span className="text-2xl" aria-hidden="true">🌟</span>
              <span>
                <span className="block font-bold">{s.name}</span>
                <span className="text-sm text-slate-500">
                  {s.className} শ্রেণি{s.section ? `, শাখা ${s.section}` : ""}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
