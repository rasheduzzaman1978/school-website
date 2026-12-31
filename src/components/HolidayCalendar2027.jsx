"use client";

import { useMemo, useState } from "react";
import { HOLIDAY_2027_IMAGE } from "@/lib/holiday2027Image";
import { SCHOOL_LOGO } from "@/lib/schoolLogo";

const HOLIDAYS_2027 = [
  ["০১", "* শব-ই-মিরাজ", "বুধবার, ০৬ জানুয়ারি ২০২৭", "২২ পৌষ ১৪৩৩", "০১"],
  ["০২", "* শব-ই-বরাত", "রবিবার, ২৪ জানুয়ারি ২০২৭", "১০ মাঘ ১৪৩৩", "০১"],
  ["০৩", "* শ্রী শ্রী সরস্বতী পূজা", "বৃহস্পতিবার, ১১ ফেব্রুয়ারি ২০২৭", "২৮ মাঘ ১৪৩৩", "০১"],
  ["০৪", "* মাঘী পূর্ণিমা", "শনিবার, ২০ ফেব্রুয়ারি ২০২৭", "০৭ ফাল্গুন ১৪৩৩", "০০"],
  ["০৫", "** শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস", "রবিবার, ২১ ফেব্রুয়ারি ২০২৭", "০৮ ফাল্গুন ১৪৩৩", "০১"],
  ["০৬", "* পবিত্র রমজান, * জুমাতুল বিদা (০৫ মার্চ), শ্রী শ্রী শিবরাত্রি (০৬ মার্চ), * শব-ই-কদর (০৭ মার্চ) এবং ঈদুল ফিতর (১০ মার্চ)", "বুধবার, ২৪ ফেব্রুয়ারি ২০২৭ থেকে শনিবার ১৩ মার্চ ২০২৭ পর্যন্ত ১৮ দিন", "১১ ফাল্গুন ১৪৩৩ থেকে ২৮ ফাল্গুন ১৪৩৩", "১২"],
  ["০৭", "* শুভ দোলযাত্রা", "সোমবার, ২২ মার্চ ২০২৭", "০৮ চৈত্র ১৪৩৩", "০১"],
  ["০৮", "** স্বাধীনতা ও জাতীয় দিবস", "শুক্রবার, ২৬ মার্চ ২০২৭", "১২ চৈত্র ১৪৩৩", "০০"],
  ["০৯", "ইস্টার সানডে", "রবিবার, ২৮ মার্চ ২০২৭", "১৪ চৈত্র ১৪৩৩", "০১"],
  ["১০", "বৈসাবি উৎসব", "সোমবার, ১২ এপ্রিল ২০২৭", "২৯ চৈত্র ১৪৩৩", "০১"],
  ["১১", "চৈত্র সংক্রান্তি", "মঙ্গলবার, ১৩ এপ্রিল ২০২৭", "৩০ চৈত্র ১৪৩৩", "০১"],
  ["১২", "বাংলা নববর্ষ", "বুধবার, ১৪ এপ্রিল ২০২৭", "০১ বৈশাখ ১৪৩৪", "০১"],
  ["১৩", "মে দিবস", "শনিবার, ০১ মে ২০২৭", "১৮ বৈশাখ ১৪৩৪", "০০"],
  ["১৪", "* পবিত্র ঈদুল আযহা (১৬ মে), * বুদ্ধ পূর্ণিমা (বৈশাখী পূর্ণিমা) (১৯ মে), গ্রীষ্মকালীন অবকাশ", "রবিবার, ১৬ মে থেকে বৃহস্পতিবার ২৭ মে ২০২৭ পর্যন্ত ১২ দিন", "০২ জ্যৈষ্ঠ ১৪৩৪ থেকে ১৩ জ্যৈষ্ঠ ১৪৩৪", "১০"],
  ["১৫", "* পবিত্র আশুরা (মহররম)", "বুধবার, ১৬ জুন ২০২৭", "০২ আষাঢ় ১৪৩৪", "০১"],
  ["১৬", "* আখেরী চাহার সোম্বা", "বুধবার, ২৮ জুলাই ২০২৭", "১৩ শ্রাবণ ১৪৩৪", "০১"],
  ["১৭", "** জুলাই গণঅভ্যুত্থান দিবস", "বৃহস্পতিবার, ০৫ আগস্ট ২০২৭", "২১ শ্রাবণ ১৪৩৪", "০১"],
  ["১৮", "* ঈদ-ই-মিলাদুন্নবী (সা.)", "রবিবার, ১৫ আগস্ট ২০২৭", "৩১ শ্রাবণ ১৪৩৪", "০১"],
  ["১৯", "* শুভ জন্মাষ্টমী", "বুধবার, ২৫ আগস্ট ২০২৭", "১০ ভাদ্র ১৪৩৪", "০১"],
  ["২০", "ফাতেহা-ই-ইয়াজদাহম", "সোমবার, ১৩ সেপ্টেম্বর ২০২৭", "২৯ ভাদ্র ১৪৩৪", "০১"],
  ["২১", "* দুর্গাপূজা (বিজয়া দশমী ১০ অক্টোবর)", "বৃহস্পতিবার, ০৭ অক্টোবর থেকে ১১ অক্টোবর সোমবার ২০২৭ পর্যন্ত ০৫ দিন", "২২ আশ্বিন ১৪৩৪ থেকে ২৬ আশ্বিন ১৪৩৪", "০৩"],
  ["২২", "* শ্রী শ্রী লক্ষ্মীপূজা/প্রবারণা পূর্ণিমা (আশ্বিনী পূর্ণিমা)", "বৃহস্পতিবার, ১৪ অক্টোবর ২০২৭", "২৯ আশ্বিন ১৪৩৪", "০১"],
  ["২৩", "* শ্রী শ্রী শ্যামাপূজা", "বৃহস্পতিবার, ২৮ অক্টোবর ২০২৭", "১২ কার্তিক ১৪৩৪", "০১"],
  ["২৪", "** জাতীয় বিপ্লব ও সংহতি দিবস", "রবিবার, ০৭ নভেম্বর ২০২৭", "২২ কার্তিক ১৪৩৪", "০১"],
  ["২৫", "শীতকালীন অবকাশ, ** বিজয় দিবস (১৬ ডিসেম্বর) এবং যীশু খ্রীষ্টের জন্মদিন (বড়দিন) (২৫ ডিসেম্বর)", "মঙ্গলবার, ১৪ ডিসেম্বর থেকে ২৮ ডিসেম্বর মঙ্গলবার ২০২৭ পর্যন্ত ১৫ দিন", "২৯ অগ্রহায়ণ ১৪৩৪ থেকে ১৩ পৌষ ১৪৩৪", "১১"]
];

export default function HolidayCalendar2027() {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return HOLIDAYS_2027;
    return HOLIDAYS_2027.filter((r) => r.join(" ").includes(q));
  }, [query]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3 print:hidden">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ছুটি খুঁজুন (যেমন: ঈদ, পূজা, ডিসেম্বর)"
          className="w-full max-w-sm rounded-xl border border-slate-300 bg-white px-4 py-2 text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
        />
        <button
          onClick={() => window.print()}
          className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800"
        >
          🖨️ প্রিন্ট করুন
        </button>
        <a
          href={HOLIDAY_2027_IMAGE}
          download="Holiday_Calendar_2027.jpeg"
          className="rounded-xl border border-green-700 px-4 py-2 font-semibold text-green-800 hover:bg-green-50 dark:text-green-300"
        >
          ⬇️ প্রজ্ঞাপনের ছবি ডাউনলোড
        </a>
      </div>

      <div className="holiday-print bg-white text-black">
        <style>{`@media print { @page { size: A4 portrait; margin: 0; } body * { visibility: hidden; } .holiday-print, .holiday-print * { visibility: visible; } .holiday-print { position: absolute; left: 0; top: 0; width: 100%; padding: 10mm; } thead { display: table-header-group; } tr { page-break-inside: avoid; } }`}</style>
        <div className="mb-3 flex items-center justify-center gap-4 border-b-2 border-[#1a7a4a] pb-3 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={SCHOOL_LOGO} alt="বিদ্যালয়ের লোগো" className="h-16 w-16 shrink-0 rounded-full object-cover" />
          <div>
            <h2 className="text-[24px] font-extrabold leading-tight text-[#1a7a4a]">গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়</h2>
            <p className="text-sm">গ্রাম: পারকুল, ডাকঘর: গয়হাট্টা-৬৭৬২, উল্লাপাড়া, সিরাজগঞ্জ।</p>
          </div>
        </div>
        <h3 className="mb-1 text-center text-lg font-bold">
          সরকারি প্রাথমিক বিদ্যালয়সমূহের ২০২৭ (১৪৩৩-১৪৩৪ বঙ্গাব্দ) শিক্ষাবর্ষের ছুটির তালিকা
        </h3>
        <p className="mb-3 text-center text-sm">
          প্রাথমিক ও গণশিক্ষা মন্ত্রণালয়ের প্রজ্ঞাপন, তারিখ: ৩০ ডিসেম্বর ২০২৬ খ্রিষ্টাব্দ
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="bg-green-800 text-white [print-color-adjust:exact]">
                <th className="border border-slate-400 px-2 py-2">ক্রমিক নং</th>
                <th className="border border-slate-400 px-2 py-2 text-left">পর্বের নাম</th>
                <th className="border border-slate-400 px-2 py-2">ছুটির তারিখ ও দিন (সাপ্তাহিক ছুটিসহ)</th>
                <th className="border border-slate-400 px-2 py-2">বঙ্গাব্দের তারিখ</th>
                <th className="border border-slate-400 px-2 py-2">দিন সংখ্যা (সাপ্তাহিক ছুটি ব্যতীত)</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r[0]} className="odd:bg-green-50 [print-color-adjust:exact]">
                  <td className="border border-slate-400 px-2 py-2 text-center">{r[0]}</td>
                  <td className="border border-slate-400 px-2 py-2">{r[1]}</td>
                  <td className="border border-slate-400 px-2 py-2 text-center">{r[2]}</td>
                  <td className="border border-slate-400 px-2 py-2 text-center">{r[3]}</td>
                  <td className="border border-slate-400 px-2 py-2 text-center">{r[4]}</td>
                </tr>
              ))}
              <tr className="font-bold">
                <td colSpan={2} className="border border-slate-400 px-2 py-2 text-right">মোট=</td>
                <td className="border border-slate-400 px-2 py-2 text-center">৭১ দিন</td>
                <td className="border border-slate-400 px-2 py-2" />
                <td className="border border-slate-400 px-2 py-2 text-center">৫৪</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm">* চাঁদ দেখার উপর নির্ভরশীল।</p>
        {filtered.length === 0 && (
          <p className="py-6 text-center text-slate-500 print:hidden">কোনো ছুটি পাওয়া যায়নি।</p>
        )}
      </div>

      <details className="mt-6 print:hidden">
        <summary className="cursor-pointer font-semibold text-green-800 dark:text-green-300">
          মূল প্রজ্ঞাপনের ছবি দেখুন
        </summary>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={HOLIDAY_2027_IMAGE} alt="২০২৭ সালের ছুটির তালিকার প্রজ্ঞাপন" className="mx-auto mt-3 w-full max-w-2xl rounded-xl border" />
      </details>
    </div>
  );
}
