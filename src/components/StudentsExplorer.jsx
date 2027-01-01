"use client";

import { useState } from "react";
import Link from "next/link";
import {
  FiUsers,
  FiChevronDown,
  FiBookOpen,
  FiCalendar,
  FiSettings,
  FiArrowRight,
} from "react-icons/fi";
import { authClient } from "@/lib/auth-client";
import { classDisplayLabel } from "@/lib/classes";

const bn = (n) => Number(n).toLocaleString("bn-BD");
// বছর কমা ছাড়া বাংলা সংখ্যায় (যেমন ২০২৭, ২,০২৭ নয়)
const bnYear = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);

export default function StudentsExplorer({
  stats: currentStats,
  statsByYear,
  currentYear = new Date().getFullYear(),
}) {
  const [year, setYear] = useState(String(currentYear));
  const [openIndex, setOpenIndex] = useState(0);
  const { data: session } = authClient.useSession();

  // নির্বাচিত শিক্ষাবর্ষের পরিসংখ্যান (না থাকলে বর্তমান বছরের)
  const stats = statsByYear?.[year] || (year === String(currentYear) ? currentStats : null);
  const hasStats = stats && stats.some((x) => x.total > 0);
  const totalBoys = (stats || []).reduce((s, x) => s + x.boys, 0);
  const totalGirls = (stats || []).reduce((s, x) => s + x.girls, 0);
  const grandTotal = totalBoys + totalGirls;
  const maxTotal = Math.max(1, ...(stats || []).map((s) => s.total));

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 transition-colors duration-300 dark:bg-zinc-950">
      <div className="mx-auto max-w-6xl">
        {/* Hero */}
        <div className="mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-teal-700 via-emerald-600 to-green-600 p-8 text-white shadow-lg">
          <h1 className="flex items-center gap-3 text-2xl font-bold md:text-4xl">
            <FiUsers className="text-3xl md:text-4xl" />
            শিক্ষার্থীবৃন্দ
          </h1>
          <p className="mt-2 text-white/90">
            গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়, উল্লাপাড়া, সিরাজগঞ্জ
          </p>

          {/* শিক্ষাবর্ষ নির্বাচন (ড্রপডাউন) */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <label
              htmlFor="academic-year"
              className="flex items-center gap-2 font-semibold"
            >
              <FiCalendar /> শিক্ষাবর্ষ:
            </label>
            <div className="relative">
              <select
                id="academic-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="appearance-none rounded-full bg-white py-2 pl-5 pr-10 font-bold text-teal-700 shadow outline-none transition hover:bg-teal-50 focus:ring-2 focus:ring-white/70"
              >
                {[2026, 2027, 2028, 2029, 2030].map((y) => (
                  <option key={y} value={y}>
                    {bnYear(y)}
                    {y > currentYear ? " (আসন্ন)" : ""}
                  </option>
                ))}
              </select>
              <FiChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-teal-700" />
            </div>
          </div>

          {hasStats && (
            <div className="mt-6 grid grid-cols-3 gap-3 md:gap-4">
              {[
                { label: "মোট শিক্ষার্থী", value: grandTotal },
                { label: "ছাত্র", value: totalBoys },
                { label: "ছাত্রী", value: totalGirls },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl bg-white/15 p-4 text-center backdrop-blur"
                >
                  <p className="text-2xl font-extrabold md:text-4xl">
                    {bn(card.value)}
                  </p>
                  <p className="mt-1 text-sm text-white/90 md:text-base">
                    {card.label} জন
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {!hasStats ? (
          <section className="rounded-3xl border border-teal-200 bg-white p-10 text-center shadow-md dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-5xl">🎒</p>
            <h2 className="mt-4 text-2xl font-bold text-slate-800 dark:text-slate-100">
              {Number(year) > currentYear
                ? `${bnYear(year)} শিক্ষাবর্ষ আসন্ন`
                : `${bnYear(year)} শিক্ষাবর্ষের পরিসংখ্যান পাওয়া যায়নি`}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-slate-600 dark:text-slate-300">
{Number(year) > currentYear
                ? "নতুন শিক্ষাবর্ষের শিক্ষার্থী পরিসংখ্যান শীঘ্রই হালনাগাদ করা হবে। আপনার সন্তানকে ভর্তি করতে চাইলে ভর্তি পেজ থেকে বিস্তারিত জেনে নিন।"
                : "ওই শিক্ষাবর্ষের শ্রেণিভিত্তিক পরিসংখ্যান এখনো সংরক্ষিত নেই।"}
            </p>
            <Link
              href="/admissions"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-teal-600 px-6 py-3 font-bold text-white transition hover:bg-teal-700"
            >
              ভর্তির তথ্য দেখুন <FiArrowRight />
            </Link>
          </section>
        ) : (
          <>
            {/* শ্রেণিভিত্তিক অ্যাকর্ডিয়ন */}
            <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-slate-800 dark:text-slate-100 md:text-2xl">
              <FiBookOpen className="text-teal-600" />
              শ্রেণিভিত্তিক শিক্ষার্থী — {bnYear(year)} শিক্ষাবর্ষ
            </h2>
            <div className="space-y-3">
              {stats.map((stat, idx) => {
                const open = openIndex === idx;
                const boysPct = stat.total
                  ? Math.round((stat.boys / stat.total) * 100)
                  : 0;
                return (
                  <div
                    key={stat.class}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <button
                      onClick={() => setOpenIndex(open ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-3 bg-gradient-to-r from-[#1e3c72] to-[#2a5298] px-5 py-4 text-left font-bold text-white transition hover:brightness-110"
                      aria-expanded={open}
                    >
                      <span className="flex items-center gap-3">
                        <FiBookOpen className="text-teal-300" />
                        {classDisplayLabel(stat.class)}
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="rounded-full bg-white/20 px-3 py-1 text-sm">
                          মোট {bn(stat.total)} জন
                        </span>
                        <FiChevronDown
                          className={`transition-transform duration-300 ${
                            open ? "rotate-180" : ""
                          }`}
                        />
                      </span>
                    </button>

                    {open && (
                      <div className="p-5">
                        <div className="grid grid-cols-3 gap-3 text-center">
                          <div className="rounded-xl bg-blue-50 p-4 dark:bg-blue-950/40">
                            <p className="text-2xl font-extrabold text-blue-700 dark:text-blue-300">
                              {bn(stat.boys)}
                            </p>
                            <p className="text-sm text-slate-600 dark:text-slate-300">
                              ছাত্র
                            </p>
                          </div>
                          <div className="rounded-xl bg-pink-50 p-4 dark:bg-pink-950/40">
                            <p className="text-2xl font-extrabold text-pink-600 dark:text-pink-300">
                              {bn(stat.girls)}
                            </p>
                            <p className="text-sm text-slate-600 dark:text-slate-300">
                              ছাত্রী
                            </p>
                          </div>
                          <div className="rounded-xl bg-teal-50 p-4 dark:bg-teal-950/40">
                            <p className="text-2xl font-extrabold text-teal-700 dark:text-teal-300">
                              {bn(stat.total)}
                            </p>
                            <p className="text-sm text-slate-600 dark:text-slate-300">
                              সর্বমোট
                            </p>
                          </div>
                        </div>

                        {/* ছাত্র-ছাত্রী অনুপাত বার */}
                        <div className="mt-4">
                          <div className="flex h-4 overflow-hidden rounded-full bg-pink-400">
                            <div
                              className="h-full bg-blue-500 transition-all duration-500"
                              style={{ width: `${boysPct}%` }}
                            />
                          </div>
                          <div className="mt-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                            <span>ছাত্র {bn(boysPct)}%</span>
                            <span>ছাত্রী {bn(100 - boysPct)}%</span>
                          </div>
                        </div>

                        {/* শ্রেণির আকার তুলনা */}
                        <div className="mt-3">
                          <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
                            <div
                              className="h-full rounded-full bg-teal-500"
                              style={{
                                width: `${Math.round(
                                  (stat.total / maxTotal) * 100
                                )}%`,
                              }}
                            />
                          </div>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            সবচেয়ে বড় শ্রেণির তুলনায় আকার
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* সারসংক্ষেপ টেবিল */}
            <section className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-md dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-6 text-center">
                <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                  শিক্ষার্থী পরিসংখ্যানের সারসংক্ষেপ
                </h2>
                <p className="text-slate-500 dark:text-slate-400">
                  শিক্ষাবর্ষ {bnYear(year)}
                </p>
                <div className="mx-auto mt-2 h-1 w-20 rounded-full bg-teal-500" />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-slate-200">
                      <th className="border-b border-slate-200 p-3 text-left dark:border-zinc-700">
                        শ্রেণি
                      </th>
                      <th className="border-b border-slate-200 p-3 text-center dark:border-zinc-700">
                        ছাত্র
                      </th>
                      <th className="border-b border-slate-200 p-3 text-center dark:border-zinc-700">
                        ছাত্রী
                      </th>
                      <th className="border-b border-slate-200 p-3 text-center dark:border-zinc-700">
                        সর্বমোট
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {stats.map((stat) => (
                      <tr
                        key={stat.class}
                        className="transition-colors hover:bg-slate-50 dark:hover:bg-zinc-800/50"
                      >
                        <td className="p-3 font-medium text-slate-700 dark:text-slate-300">
                          {classDisplayLabel(stat.class)}
                        </td>
                        <td className="p-3 text-center text-slate-600 dark:text-slate-400">
                          {bn(stat.boys)}
                        </td>
                        <td className="p-3 text-center text-slate-600 dark:text-slate-400">
                          {bn(stat.girls)}
                        </td>
                        <td className="p-3 text-center font-bold text-slate-800 dark:text-slate-100">
                          {bn(stat.total)}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-teal-600 font-bold text-white">
                      <td className="rounded-bl-xl p-3 text-lg">সর্বমোট</td>
                      <td className="p-3 text-center">{bn(totalBoys)}</td>
                      <td className="p-3 text-center">{bn(totalGirls)}</td>
                      <td className="rounded-br-xl p-3 text-center">
                        {bn(grandTotal)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* অ্যাডমিন লিংক — শুধু লগইন অবস্থায় */}
        {session?.user && (
          <div className="mt-8 text-center">
            <Link
              href="/student-info"
              className="inline-flex items-center gap-2 rounded-full bg-green-700 px-6 py-3 font-bold text-white shadow transition hover:bg-green-800"
            >
              <FiSettings />
              অ্যাডমিন: শিক্ষার্থীর তথ্য ব্যবস্থাপনা
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
