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

export default function StudentDashboardView({ student, attendance }) {
  const att = attendance || student?.attendance;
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

      {student?.results?.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.04]">
          <h3 className="font-bold">আমার ফলাফল</h3>
          <ul className="mt-2 space-y-1 text-slate-700 dark:text-zinc-300">
            {student.results.map((r) => (
              <li key={r._id}>
                <Link className="text-blue-600 underline" href={`/results/${r._id}`}>
                  {r.examName} {toBengaliDigits(r.academicYear)} — মোট {toBengaliDigits(r.total ?? "")}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
