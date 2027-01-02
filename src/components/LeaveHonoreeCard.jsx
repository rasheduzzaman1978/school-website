"use client";

import { useEffect, useState } from "react";
import { toBengaliDigits } from "@/lib/studentId";

// বছরের সবচেয়ে কম নৈমিত্তিক ছুটি নেওয়া শিক্ষক(দের) অভিনন্দন কার্ড।
// প্রকাশ্য: জানুয়ারিতে হোম ও শিক্ষক পেজে সবাই দেখবেন।
// preview: Admin ড্যাশবোর্ডে যেকোনো সময়, বছর বেছে দেখা যাবে।
export default function LeaveHonoreeCard({ preview = false }) {
  const currentYear = Number(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" })
      .format(new Date())
      .slice(0, 4)
  );
  const [year, setYear] = useState(currentYear);
  const [data, setData] = useState(null);

  useEffect(() => {
    const url = preview
      ? `/api/leave-honorees?preview=1&year=${year}`
      : "/api/leave-honorees";
    fetch(url, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => setData(null));
  }, [preview, year]);

  const honorees = data?.honorees || [];
  if (!preview && (!data?.show || !honorees.length)) return null;

  const shownYear = data?.year || year;
  const years = [];
  for (let y = currentYear; y >= 2026; y -= 1) years.push(y);

  return (
    <section
      aria-label="সবচেয়ে কম নৈমিত্তিক ছুটি নেওয়া শিক্ষককে অভিনন্দন"
      className="mx-auto my-6 w-full max-w-6xl px-3 sm:px-5"
    >
      <div className="relative overflow-hidden rounded-3xl border-2 border-amber-300 bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-600 p-6 text-center text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -left-8 -top-8 h-32 w-32 rounded-full bg-amber-300/20" />
        <div className="pointer-events-none absolute -bottom-10 -right-8 h-36 w-36 rounded-full bg-amber-300/20" />
        <div className="relative">
          <div className="text-5xl" aria-hidden="true">🏆</div>
          <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            অভিনন্দন!
          </h2>
          <p className="mx-auto mt-2 max-w-2xl leading-relaxed text-emerald-50">
            {toBengaliDigits(shownYear)} সালে সবচেয়ে কম নৈমিত্তিক ছুটি নিয়ে
            নিয়মিত উপস্থিতির জন্য আন্তরিক অভিনন্দন ও ধন্যবাদ।
          </p>

          {preview && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm">
              <span className="rounded-full bg-amber-300 px-3 py-1 font-bold text-emerald-900">
                প্রিভিউ — জানুয়ারিতে সবার জন্য প্রকাশিত হবে
              </span>
              <label className="flex items-center gap-2">
                বছর
                <select
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="rounded-lg bg-white px-2 py-1 font-semibold text-emerald-900"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {toBengaliDigits(y)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {honorees.length ? (
            <div className="mt-6 flex flex-wrap justify-center gap-5">
              {honorees.map((h) => (
                <div
                  key={h.name}
                  className="w-52 rounded-2xl bg-white/95 p-4 text-slate-800 shadow-lg"
                >
                  {h.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={h.photo}
                      alt={h.name}
                      className="mx-auto h-28 w-24 rounded-xl object-cover ring-4 ring-amber-300"
                    />
                  ) : (
                    <div className="mx-auto flex h-28 w-24 items-center justify-center rounded-xl bg-emerald-50 text-5xl ring-4 ring-amber-300">
                      👤
                    </div>
                  )}
                  <div className="mt-3 font-extrabold">{h.name}</div>
                  <div className="text-sm text-slate-500">{h.designation}</div>
                  <div className="mt-2 inline-block rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800">
                    নৈমিত্তিক ছুটি: {toBengaliDigits(h.days)} দিন
                  </div>
                </div>
              ))}
            </div>
          ) : (
            preview && (
              <p className="mt-5 text-emerald-50">
                {toBengaliDigits(shownYear)} সালে অনুমোদিত ছুটির তথ্য এখনো
                নেই, তাই কার্ড দেখানো হচ্ছে না।
              </p>
            )
          )}
        </div>
      </div>
    </section>
  );
}
