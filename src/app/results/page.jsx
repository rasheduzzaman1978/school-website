import Link from "next/link";
import {
  FaAward,
  FaBookOpen,
  FaExclamationTriangle,
  FaGraduationCap,
  FaSyncAlt,
  FaTrophy,
  FaUsers,
} from "react-icons/fa";

import { getResults } from "../lib/data";
import { addResult, deleteResult } from "../lib/action";
import AddResultModal from "@/components/AddResultModal";
import ResultsTable from "@/components/ResultsTable";
import ResultsExcelTools from "@/components/ResultsExcelTools";
import { getViewerRole, canSeeUnpublishedResults } from "@/lib/viewer-role";
import { getResultPublishEntries } from "@/lib/result-publish";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "ফলাফল | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
  description:
    "গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ের শিক্ষার্থীদের পরীক্ষার ফলাফল ও মেধাক্রম।",
};

const toBengaliNumber = (value) =>
  String(value ?? 0).replace(/\d/g, (digit) => "০১২৩৪৫৬৭৮৯"[digit]);

export default async function ResultsPage() {
  let results = [];
  let loadError = false;

  const role = await getViewerRole();
  const canSeeUnpublished = canSeeUnpublishedResults(role);
  const publishEntries = await getResultPublishEntries();
  try {
    results = await getResults(canSeeUnpublished);
  } catch (error) {
    console.error("Results Load Error:", error);
    loadError = true;
  }

  const classCount = new Set(
    results.map((result) => result.class).filter(Boolean)
  ).size;

  const examCount = new Set(
    results.map((result) => result.examName).filter(Boolean)
  ).size;

  const highestTotal = results.reduce(
    (highest, result) => Math.max(highest, Number(result.total) || 0),
    0
  );

  const stats = [
    {
      icon: FaUsers,
      label: "মোট ফলাফল",
      value: toBengaliNumber(results.length),
      color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-sky-300",
    },
    {
      icon: FaGraduationCap,
      label: "শ্রেণি",
      value: toBengaliNumber(classCount),
      color:
        "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
    },
    {
      icon: FaBookOpen,
      label: "পরীক্ষা",
      value: toBengaliNumber(examCount),
      color:
        "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
    },
    {
      icon: FaTrophy,
      label: "সর্বোচ্চ মোট নম্বর",
      value: toBengaliNumber(highestTotal),
      color:
        "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#020817]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#04122d] via-blue-700 to-green-600 text-white">
        <div className="absolute -left-20 -top-24 h-72 w-72 rounded-full bg-cyan-300/20 blur-3xl" />
        <div className="absolute -bottom-28 right-0 h-80 w-80 rounded-full bg-yellow-300/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-14 md:px-6 md:py-20">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold backdrop-blur">
                <FaAward className="text-yellow-300" />
                শিক্ষার্থীদের অর্জন
              </span>

              <h1 className="mt-5 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-6xl">
                পরীক্ষার ফলাফল
                <span className="block text-yellow-300">ও মেধাক্রম</span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-blue-50 md:text-lg">
                গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ের শিক্ষার্থীদের
                ফলাফল এখানে শ্রেণি, পরীক্ষা ও শিক্ষাবর্ষ অনুযায়ী খুঁজে
                দেখা যাবে।
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/results/check"
                className="inline-flex items-center gap-2 rounded-xl bg-yellow-400 px-6 py-3 text-base font-extrabold text-green-950 shadow-lg transition hover:bg-yellow-300"
              >
                🔎 ফলাফল চেক করুন
              </Link>
              <Link
                href="/results/archive"
                className="inline-flex items-center gap-2 rounded-xl border border-white/50 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
              >
                📄 পুরনো ফলাফলের PDF আর্কাইভ দেখুন
              </Link>
              </div>
            </div>

            <div className="shrink-0 rounded-3xl border border-white/20 bg-white/10 p-5 shadow-xl backdrop-blur">
              <p className="mb-3 text-sm font-semibold text-blue-50">
                নতুন ফলাফল প্রকাশ করতে চান?
              </p>
              <AddResultModal addResultAction={addResult} />
              <ResultsExcelTools results={results} />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-14">
        {/* Statistics */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <article
                key={stat.label}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-slate-700 dark:bg-[#04122d]"
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl text-xl ${stat.color}`}
                >
                  <Icon />
                </span>
                <p className="mt-4 text-3xl font-extrabold text-slate-900 dark:text-white">
                  {stat.value}
                </p>
                <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
                  {stat.label}
                </p>
              </article>
            );
          })}
        </div>

        {/* Results */}
        <div className="mt-10">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white md:text-3xl">
                ফলাফলের তালিকা
              </h2>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                শুধু আইডি দিয়ে খুঁজুন (যেমন: ২০২২০০০১, শর্টহ্যান্ড ২২১-ও
                চলবে), অথবা রোল, শাখা, শ্রেণি, শিক্ষাবর্ষ ও পরীক্ষার নাম
                একসঙ্গে দিয়ে খুঁজুন।
              </p>
            </div>
          </div>

          {loadError ? (
            <div className="rounded-3xl border border-amber-200 bg-amber-50 px-6 py-14 text-center shadow-sm dark:border-amber-800 dark:bg-amber-950/30">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-3xl text-amber-600 dark:bg-amber-900/40 dark:text-amber-300">
                <FaExclamationTriangle />
              </div>
              <h3 className="mt-5 text-xl font-extrabold text-slate-900 dark:text-white">
                ফলাফলের তথ্য এখন আনা যাচ্ছে না
              </h3>
              <p className="mx-auto mt-2 max-w-xl leading-relaxed text-slate-600 dark:text-slate-300">
                সার্ভারের সঙ্গে যোগাযোগে সমস্যা হচ্ছে। কিছুক্ষণ পরে আবার
                চেষ্টা করুন। সমস্যা থাকলে বিদ্যালয়ের অফিসে যোগাযোগ করুন।
              </p>
              <a
                href="/results"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-bold text-white shadow-md transition hover:bg-blue-700"
              >
                <FaSyncAlt />
                আবার চেষ্টা করুন
              </a>
            </div>
          ) : (
            <ResultsTable
              results={results}
              deleteResultAction={deleteResult}
              publishEntries={publishEntries}
              canSeeUnpublished={canSeeUnpublished}
            />
          )}
        </div>
      </section>
    </main>
  );
}
