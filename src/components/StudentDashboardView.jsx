"use client";

// শিক্ষার্থীর ড্যাশবোর্ডের মূল অংশ — শিক্ষার্থীর নিজের ড্যাশবোর্ড ও
// Admin-এর প্রিভিউ দুই জায়গাতেই একই রূপ। প্রিভিউতে PIN বদল/লগআউট
// জাতীয় কাজের অংশ থাকে না (সেগুলো ড্যাশবোর্ড পেজেই থাকে)।

import Link from "next/link";
import StudentFunSection from "@/components/StudentFunSection";
import { toBengaliDigits, formatStudentId } from "@/lib/studentId";

const ICONS = {
  "আমার নম্বরপত্র": "📄", "ফলাফল চেক": "🔎", "নোটিশ": "📢", "ভর্তি তথ্য": "🎒",
  "ক্লাস রুটিন": "🕘", "পরীক্ষার রুটিন": "🗓️", "ছুটির তালিকা": "🌴", "বর্ণমালা ও নামতা": "🔤",
};
const Card = ({ title, desc, href, badge }) => (
  <Link
    href={href}
    className="group block rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-amber-300 hover:shadow-xl dark:border-white/10 dark:bg-white/[0.04]"
  >
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-2xl shadow-md shadow-emerald-600/25 transition group-hover:scale-110">
      {ICONS[title] || "⭐"}
    </div>
    <div className="flex items-center justify-between">
      <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
      {badge != null && (
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-700">
          {toBengaliDigits(badge)}
        </span>
      )}
    </div>
    <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">{desc}</p>
  </Link>
);

const MONTHS = ["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];

// বাংলা ক্রমবাচক: ১ম, ২য়, ৩য়, ৪র্থ, ৫ম, ৬ষ্ঠ, ৭ম, ৮ম, ৯ম, ১০ম, ১১তম…
const ordinalBn = (n) => {
  const suffix = { 1: "ম", 2: "য়", 3: "য়", 4: "র্থ", 5: "ম", 6: "ষ্ঠ", 7: "ম", 8: "ম", 9: "ম", 10: "ম" }[n] || "তম";
  return `${toBengaliDigits(n)}${suffix}`;
};
const MEDALS = { 1: "🥇", 2: "🥈", 3: "🥉" };
const meritBadgeClass = (pos) =>
  pos === 1
    ? "bg-amber-400 text-amber-950"
    : pos === 2
      ? "bg-slate-300 text-slate-800"
      : pos === 3
        ? "bg-amber-700 text-white"
        : pos <= 10
          ? "bg-emerald-100 text-emerald-800"
          : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-zinc-300";

const SUBJECT_LABELS = {
  environment: "পরিবেশ পরিচিতি", bangla: "বাংলা", english: "ইংরেজি",
  math: "গণিত", science: "বিজ্ঞান", bawobi: "বাংলাদেশ ও বিশ্বপরিচয়",
  religion: "ধর্ম", others: "অন্যান্য",
};

// ফলাফল যেমনই হোক, উৎসাহের বাণী থাকবেই — কখনো লজ্জা দেওয়া নয়।
const ENCOURAGEMENTS = [
  "চেষ্টা চালিয়ে যাও — পরের পরীক্ষায় আরও ভালো হবে, ইনশাআল্লাহ।",
  "প্রতিদিন একটু একটু করে পড়লেই সাফল্য আসবে। তুমি পারবে!",
  "ভুল থেকে শেখাই সবচেয়ে বড় শিক্ষা। হাল ছেড়ো না!",
  "নিয়মিত পড়াশোনা আর ধৈর্যই সাফল্যের চাবিকাঠি। এগিয়ে যাও!",
  "আজকের চেষ্টাই আগামী দিনের সাফল্য। মন দিয়ে পড়ো!",
  "নিজের উপর বিশ্বাস রাখো — পরিশ্রম কখনো বৃথা যায় না।",
];

export default function StudentDashboardView({ student, attendance }) {
  const att = attendance || student?.attendance;
  const results = student?.results || [];
  const combinedMerits = student?.combinedMerits || [];

  // শীর্ষ-৩ অর্জন (পরীক্ষা বা সম্মিলিত) — সবচেয়ে সাম্প্রতিক বছরের সেরাটি কার্ডে
  const topThree = [
    ...results
      .filter((r) => r.meritPosition >= 1 && r.meritPosition <= 3)
      .map((r) => ({
        key: `exam-${r._id}`,
        position: r.meritPosition,
        year: Number(r.academicYear) || 0,
        combined: false,
        label: `${r.examName} ${toBengaliDigits(r.academicYear)}`,
        className: r.className,
        section: r.section,
        total: r.total,
      })),
    ...combinedMerits
      .filter((c) => c.meritPosition >= 1 && c.meritPosition <= 3)
      .map((c) => ({
        key: `combined-${c.academicYear}`,
        position: c.meritPosition,
        year: Number(c.academicYear) || 0,
        combined: true,
        label: `সম্মিলিত ফলাফল ${toBengaliDigits(c.academicYear)} (${toBengaliDigits(c.examCount)} পরীক্ষা)`,
        className: c.className,
        section: c.section,
        total: c.total,
      })),
  ].sort(
    (a, b) =>
      b.year - a.year ||
      a.position - b.position ||
      Number(b.combined) - Number(a.combined)
  );
  const bestTop = topThree[0] || null;
  const bestPosition = Math.min(
    ...[...results, ...combinedMerits].map((r) => r.meritPosition ?? Infinity),
    Infinity
  );

  // কোনো বিষয়ে ৩৩-এর কম থাকলে নরমভাবে অনুশীলনের কথা (সর্বশেষ পরীক্ষা থেকে)
  const latestResult = [...results].sort(
    (a, b) => (Number(b.academicYear) || 0) - (Number(a.academicYear) || 0)
  )[0];
  const weakSubjects = latestResult?.subjects
    ? Object.entries(latestResult.subjects)
        .filter(([, v]) => v !== "" && v != null && Number(v) < 33)
        .map(([k]) => SUBJECT_LABELS[k] || k)
    : [];

  // উৎসাহের বাণী: শিক্ষার্থীভেদে ঘুরবে, যাতে সবার একই না হয়
  const seed = String(student?.profile?.studentId || "")
    .split("")
    .reduce((s, ch) => s + (ch.charCodeAt(0) || 0), 0);
  const encouragement =
    bestPosition <= 3
      ? null
      : bestPosition <= 10
        ? "তুমি মেধাতালিকার প্রথম ১০-এর মধ্যে আছো — খুব ভালো! এভাবেই এগিয়ে যাও।"
        : ENCOURAGEMENTS[seed % ENCOURAGEMENTS.length];

  const classSectionLabel = (className, section) =>
    `${className || ""} শ্রেণি${section && section !== "প্রযোজ্য নয়" ? `, শাখা ${section}` : ""}`;

  return (
    <div className="space-y-6">
      {student?.profile && (
        <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.04]">
          {student.profile.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={student.profile.photo} alt="শিক্ষার্থীর ছবি" className="h-40 w-32 shrink-0 rounded-2xl object-cover shadow-lg ring-4 ring-emerald-500/70 ring-offset-2" />
          ) : (
            <div className="flex h-40 w-32 shrink-0 flex-col items-center justify-center gap-2 rounded-2xl bg-slate-100 text-5xl ring-4 ring-slate-200 ring-offset-2 dark:bg-white/10"><span>👤</span><span className="text-xs font-medium text-slate-500 dark:text-zinc-400">ছবি দেওয়া হয়নি</span></div>
          )}
          <div className="text-slate-800 dark:text-zinc-200">
            <p className="text-2xl font-bold">{student.profile.name}</p>
            <p>আইডি: {formatStudentId(student.profile.studentId)}</p>
            <p>
              শ্রেণি: {student.profile.currentClass} · শাখা: {student.profile.currentSection === "প্রযোজ্য নয়" ? "—" : student.profile.currentSection} · রোল:{" "}
              {toBengaliDigits(student.profile.currentRoll ?? "")}
            </p>
            <p>পিতা: {student.profile.fatherName} · মাতা: {student.profile.motherName}</p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card title="আমার নম্বরপত্র" desc="সব পরীক্ষার ফলাফল" href="/results" badge={student?.results?.length} />
        <Card title="ফলাফল চেক" desc="পরীক্ষার ফলাফল দেখো" href="/results/check" />
        <Card title="নোটিশ" desc="বিদ্যালয়ের সর্বশেষ নোটিশ" href="/notices" />
        <Card title="ভর্তি তথ্য" desc="ভর্তি সংক্রান্ত তথ্য" href="/admissions" />
        <Card title="ক্লাস রুটিন" desc="শিক্ষকদের রুটিন দেখো" href="/teachers" />
        <Card title="পরীক্ষার রুটিন" desc="পরীক্ষার সময়সূচি" href="/exam-routine" />
        <Card title="ছুটির তালিকা" desc="২০২৭ সালের ছুটি" href="/holidays" />
        <Card title="বর্ণমালা ও নামতা" desc="পোস্টার দেখো ও প্রিন্ট করো" href="/learn/posters" />
      </div>

      {att && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.04]">
          <h3 className="font-bold">আমার হাজিরা — {MONTHS[Number((att.month || "").slice(5, 7)) - 1] || ""} মাস</h3>
          <p className="mt-2 text-slate-700 dark:text-zinc-300">
            কর্মদিবস {toBengaliDigits(att.workingDays ?? 0)} দিন · উপস্থিত {toBengaliDigits(att.present ?? 0)} দিন · অনুপস্থিত {toBengaliDigits(att.absent ?? 0)} দিন
            {att.percent != null && <> · উপস্থিতি {toBengaliDigits(att.percent)}%</>}
          </p>
        </div>
      )}

      <StudentFunSection name={student?.profile?.name} />

      {att?.perfectAttendance && (
        <div className="rounded-2xl bg-gradient-to-r from-green-700 to-emerald-600 p-5 text-center text-white shadow">
          <div className="text-3xl">🏆</div>
          <p className="mt-2 text-lg font-bold">
            অভিনন্দন! তুমি {MONTHS[Number((att.month || "").slice(5, 7)) - 1] || ""} মাসের সব কর্মদিবসে বিদ্যালয়ে উপস্থিত ছিলে।
          </p>
        </div>
      )}

      {student?.publishNotices?.length > 0 && (
        <div className="grid gap-2">
          {student.publishNotices.map((notice) => (
            <p
              key={`${notice.year}-${notice.examName}`}
              className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
            >
              {notice.label} ({toBengaliDigits(notice.year)}): {notice.message}
            </p>
          ))}
        </div>
      )}

      {results.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.04]">
          <h3 className="font-bold">আমার ফলাফল</h3>

          {bestTop && (
            <div className="mt-4 overflow-hidden rounded-2xl bg-gradient-to-r from-green-800 via-emerald-700 to-green-600 p-5 text-white shadow-lg ring-2 ring-amber-300/70">
              <div className="flex flex-wrap items-center gap-5">
                {student?.profile?.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={student.profile.photo} alt="শিক্ষার্থীর ছবি" className="h-28 w-24 shrink-0 rounded-2xl object-cover shadow-lg ring-4 ring-amber-300" />
                ) : (
                  <div className="flex h-28 w-24 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-5xl ring-4 ring-amber-300/70">👤</div>
                )}
                <div className="min-w-0">
                  <p className="text-3xl">{MEDALS[bestTop.position]} 🏆</p>
                  <p className="mt-1 text-xl font-bold">
                    অভিনন্দন, {student?.profile?.name}!
                  </p>
                  <p className="mt-1 text-emerald-50">
                    {bestTop.label}-এ তুমি {classSectionLabel(bestTop.className, bestTop.section)}-এ
                    মেধাক্রমে <span className="font-bold text-amber-300">{ordinalBn(bestTop.position)}</span> হয়েছো
                    (মোট {toBengaliDigits(bestTop.total ?? "")})। তোমার এই সাফল্যে আমরা গর্বিত!
                  </p>
                  {topThree.length > 1 && (
                    <p className="mt-1 text-sm text-emerald-100">
                      আরও {toBengaliDigits(topThree.length - 1)}টি ক্ষেত্রেও তুমি প্রথম তিনের মধ্যে আছো। 🌟
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <ul className="mt-4 space-y-2 text-slate-700 dark:text-zinc-300">
            {results.map((r) => (
              <li key={r._id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Link className="text-blue-600 underline" href={`/results/${r._id}`}>
                  {r.examName} {toBengaliDigits(r.academicYear)} — মোট {toBengaliDigits(r.total ?? "")}
                </Link>
                {r.meritPosition != null && (
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${meritBadgeClass(r.meritPosition)}`}>
                    {MEDALS[r.meritPosition] ? `${MEDALS[r.meritPosition]} ` : ""}মেধাক্রম {ordinalBn(r.meritPosition)}
                    {r.meritCount ? ` (${toBengaliDigits(r.meritCount)} জনের মধ্যে)` : ""}
                  </span>
                )}
              </li>
            ))}
            {combinedMerits.map((c) => (
              <li key={`combined-${c.academicYear}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold">
                <span>
                  সম্মিলিত ফলাফল {toBengaliDigits(c.academicYear)} ({toBengaliDigits(c.examCount)} পরীক্ষা) — সর্বমোট {toBengaliDigits(c.total)}
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${meritBadgeClass(c.meritPosition)}`}>
                  {MEDALS[c.meritPosition] ? `${MEDALS[c.meritPosition]} ` : ""}সম্মিলিত মেধাক্রম {ordinalBn(c.meritPosition)}
                  {c.meritCount ? ` (${toBengaliDigits(c.meritCount)} জনের মধ্যে)` : ""}
                </span>
              </li>
            ))}
          </ul>

          {(encouragement || weakSubjects.length > 0) && (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100">
              {encouragement && <p className="font-semibold">🌱 {encouragement}</p>}
              {weakSubjects.length > 0 && (
                <p className={encouragement ? "mt-1" : "font-semibold"}>
                  💪 {weakSubjects.join(", ")} বিষয়ে একটু বেশি অনুশীলন করলেই আরও ভালো হবে — শিক্ষকের কাছে বুঝে নিও, তুমি পারবে!
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
