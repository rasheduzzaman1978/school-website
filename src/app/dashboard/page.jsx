"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import { toBengaliDigits, formatStudentId, normalizePasswordDigits } from "@/lib/studentId";
import PasswordInput from "@/components/PasswordInput";
import LeaveHonoreeCard from "@/components/LeaveHonoreeCard";
import StudentFunSection from "@/components/StudentFunSection";
import { useCurrentAcademicYear } from "@/lib/useCurrentAcademicYear";
import { ROLE_LABELS, GENERAL_ROLES } from "@/lib/roles";

const ICONS = {
  "শিক্ষার্থী তথ্য": "🧑‍🎓", "ব্যবহারকারী ব্যবস্থাপনা": "👥", "ভর্তি আবেদন": "📝",
  "প্রাপ্ত পরামর্শ বার্তা": "💬", "শ্রেণি প্রমোশন": "⬆️", "বিদ্যালয়ের তথ্য সেটিংস": "🏫",
  "সনদপত্র": "🏅", "ফলাফল": "📊", "শিক্ষক তালিকা": "🧑‍🏫",
  "ফলাফল এন্ট্রি": "✏️", "শিক্ষার্থী সংখ্যা": "🔢", "পরীক্ষার সূচি": "🗓️",
  "ছুটির তালিকা": "🌴", "ছুটির দরখাস্ত": "📝", "ফলাফল চেক": "🔎", "নোটিশ": "📢", "ভর্তি তথ্য": "🎒", "ক্লাস রুটিন": "🕘", "পরীক্ষার রুটিন": "🗓️", "বর্ণমালা ও নামতা": "🔤", "আমার নম্বরপত্র": "📄", "আমার প্রোফাইল": "👤", "বিদ্যালয় ব্যবস্থাপনা কমিটির তথ্য": "🏫",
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

export default function DashboardPage() {
  const currentYear = useCurrentAcademicYear();
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [counts, setCounts] = useState({});
  const [online, setOnline] = useState(null);
  const [student, setStudent] = useState(null);
  const [myAttendance, setMyAttendance] = useState(null);
  const [pinForm, setPinForm] = useState({ currentPin: "", newPin: "", confirmPin: "" });
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) {
        router.replace("/login");
        return;
      }
      const data = await res.json();
      setMe(data);
      if (data.role === "admin") {
        const [students, applications, messages] = await Promise.all([
          fetch("/api/student-info", { cache: "no-store" }).then((r) => r.json()).catch(() => null),
          fetch("/api/admission-applications", { cache: "no-store" }).then((r) => r.json()).catch(() => null),
          fetch("/api/feedback", { cache: "no-store" }).then((r) => r.json()).catch(() => null),
        ]);
        const list = (d, keys) => {
          if (Array.isArray(d)) return d.length;
          for (const k of keys) if (Array.isArray(d?.[k])) return d[k].length;
          return null;
        };
        const studentList = Array.isArray(students)
          ? students
          : students?.students || students?.data || null;
        setCounts({
          // বর্তমান শিক্ষাবর্ষের (ডিফল্ট ২০২৬) অধ্যয়নরত শিক্ষার্থী
          students: Array.isArray(studentList)
            ? (() => {
                const active = studentList.filter(
                  (s) =>
                    !s.status ||
                    ["active", "promoted", "repeat"].includes(s.status)
                );
                const years = [
                  ...new Set(
                    active.map((s) =>
                      Number(s.academicYear ?? s.year ?? currentYear)
                    )
                  ),
                ];
                const year = years.includes(currentYear)
                  ? currentYear
                  : Math.max(...years, currentYear);
                return active.filter(
                  (s) =>
                    Number(s.academicYear ?? s.year ?? currentYear) === year
                ).length;
              })()
            : list(students, ["students", "data"]),
          applications: list(applications, ["applications", "data"]),
          messages: list(messages, ["messages", "feedback", "data"]),
        });
      }
      if (data.role === "student") {
        const sres = await fetch("/api/student/me", { cache: "no-store" });
        if (sres.ok) setStudent(await sres.json());
        const ares = await fetch("/api/attendance", { cache: "no-store" });
        if (ares.ok) setMyAttendance(await ares.json().catch(() => null));
      }
    })();
  }, [router, currentYear]);

  useEffect(() => {
    if (me?.role !== "admin") return;
    const loadOnline = () =>
      fetch("/api/presence", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => setOnline(d?.online || []))
        .catch(() => {});
    loadOnline();
    const timer = setInterval(loadOnline, 30000);
    return () => clearInterval(timer);
  }, [me?.role]);

  if (!me) {
    return <div className="mx-auto max-w-5xl px-4 py-16 text-center">লোড হচ্ছে…</div>;
  }

  const logoutStudent = async () => {
    if (me?.viaAccount) await authClient.signOut().catch(() => {});
    await fetch("/api/student-pin/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };

  const changePin = async (e) => {
    e.preventDefault();
    if (pinForm.newPin !== pinForm.confirmPin) {
      toast.error("নতুন পিন দুইবার একই হতে হবে।");
      return;
    }
    const res = await fetch("/api/student-pin/change", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pinForm),
    });
    const data = await res.json().catch(() => null);
    if (res.ok) {
      toast.success("পিন বদলানো হয়েছে। নতুন পিন দিয়ে আবার লগইন করুন।");
      await logoutStudent();
    } else {
      toast.error(data?.message || "পিন বদলানো যায়নি।");
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="rounded-3xl bg-gradient-to-r from-emerald-800 via-emerald-600 to-teal-500 p-6 shadow-lg sm:p-8">
      <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
        {me.role === "admin" ? "প্রধান শিক্ষক (Admin) ড্যাশবোর্ড" : me.role === "teacher" ? "সহকারী শিক্ষক ড্যাশবোর্ড" : me.role === "disabled" ? "অ্যাকাউন্ট বন্ধ" : `${ROLE_LABELS[me.role] || ""} ড্যাশবোর্ড`}
      </h1>
      {me.role === "student" && student?.profile?.name && (
        <p className="mt-2 font-medium text-emerald-50">স্বাগতম, {student.profile.name}</p>
      )}
      {me.user && (
        <p className="mt-2 font-medium text-emerald-50">
          স্বাগতম, {me.user.name}
        </p>
      )}
      </div>

      {me.mustChangePassword && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (normalizePasswordDigits(pwForm.newPassword) !== normalizePasswordDigits(pwForm.confirmPassword)) return toast.error("নতুন পাসওয়ার্ড দুইবার একই হতে হবে।");
            if (pwForm.newPassword.length < 8) return toast.error("পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।");
            const current = normalizePasswordDigits(pwForm.currentPassword);
            const attempt = (cur) => authClient.changePassword({
              currentPassword: cur,
              newPassword: normalizePasswordDigits(pwForm.newPassword),
              revokeOtherSessions: true,
            });
            let res = await attempt(current);
            if (res?.error && current !== pwForm.currentPassword) res = await attempt(pwForm.currentPassword);
            if (res?.error) return toast.error("বর্তমান পাসওয়ার্ড সঠিক নয়।");
            await fetch("/api/me/password-changed", { method: "POST" });
            toast.success("পাসওয়ার্ড বদলানো হয়েছে।");
            setMe({ ...me, mustChangePassword: false });
          }}
          className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5"
        >
          <h3 className="font-bold text-amber-900">প্রথম লগইনে নিজের নতুন পাসওয়ার্ড বসান</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <PasswordInput required placeholder="অস্থায়ী পাসওয়ার্ড" value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} className="h-11 rounded-lg border px-3" />
            <PasswordInput required placeholder="নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)" value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} className="h-11 rounded-lg border px-3" />
            <PasswordInput required placeholder="নতুন পাসওয়ার্ড আবার" value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} className="h-11 rounded-lg border px-3" />
          </div>
          <button className="mt-3 rounded-lg bg-emerald-600 px-5 py-2 font-semibold text-white">পাসওয়ার্ড বদলান</button>
        </form>
      )}

      {me.role === "pending" && (
        <p className="mt-6 rounded-xl bg-amber-50 p-4 text-amber-800">
          আপনার অ্যাকাউন্ট এখনো Admin-এর অনুমোদন পায়নি। অনুমোদন পেলে এখানে আপনার কাজের অপশন আসবে।
        </p>
      )}
      {me.role === "disabled" && (
        <p className="mt-6 rounded-xl bg-red-50 p-4 text-red-700">
          আপনার অ্যাকাউন্ট বন্ধ করা হয়েছে। প্রধান শিক্ষকের সঙ্গে যোগাযোগ করুন।
        </p>
      )}

      {me.role === "admin" && (
        <div className="mt-8 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
          <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
            </span>
            এখন অনলাইনে: {toBengaliDigits(online?.length ?? 0)} জন
          </h3>
          {online && online.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {online.map((o) => (
                <li key={o.id} className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
                  🟢 {o.name}
                  <span className="text-emerald-600 dark:text-emerald-300">
                    {" · "}
                    {o.role === "student" ? `শিক্ষার্থী${o.detail ? ` (${o.detail})` : ""}` : ROLE_LABELS[o.role] || o.role}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">এই মুহূর্তে কেউ অনলাইনে নেই।</p>
          )}
        </div>
      )}

      {me.role === "admin" && <LeaveHonoreeCard preview />}

      {me.role === "admin" && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card title="শিক্ষার্থী তথ্য" desc="তথ্য দেখা, হালনাগাদ, প্রিন্ট" href="/student-info" badge={counts.students} />
          <Card title="ব্যবহারকারী ব্যবস্থাপনা" desc="শিক্ষকের অ্যাকাউন্ট, শিক্ষার্থীর পিন" href="/users" />
          <Card title="ভর্তি আবেদন" desc="অনলাইন আবেদনের তালিকা" href="/admissions/applications" badge={counts.applications} />
          <Card title="প্রাপ্ত পরামর্শ বার্তা" desc="পরামর্শ বাক্সের বার্তা" href="/advice/messages" badge={counts.messages} />
          <Card title="শ্রেণি প্রমোশন" desc="নতুন শিক্ষাবর্ষে উত্তীর্ণ করা" href="/student-info/promotion" />
          <Card title="বিদ্যালয়ের তথ্য সেটিংস" desc="নাম, ঠিকানা, লোগো" href="/school-settings" />
          <Card title="সনদপত্র" desc="প্রশংসাপত্র, প্রত্যয়নপত্র, ছাড়পত্র" href="/certificates/testimonial" />
          <Card title="ফলাফল" desc="ফলাফল এন্ট্রি ও তালিকা" href="/results" />
          <Card title="শিক্ষক তালিকা" desc="শিক্ষকদের তথ্য" href="/teachers" />
          <Card title="বিদ্যালয় ব্যবস্থাপনা কমিটির তথ্য" desc="কমিটির সদস্য ও মোবাইল নম্বর" href="/smc" />
          <Card title="আমার প্রোফাইল" desc="নাম, মোবাইল, ছবি ও স্বাক্ষর" href="/profile" />
        </div>
      )}

      {me.role === "teacher" && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card title="ফলাফল এন্ট্রি" desc="নম্বর তোলা ও সম্পাদনা" href="/results" />
          <Card title="শিক্ষার্থী তথ্য" desc="তথ্য দেখা ও হালনাগাদ" href="/student-info" />
          <Card title="শিক্ষার্থী সংখ্যা" desc="শ্রেণিভিত্তিক তালিকা" href="/students" />
          <Card title="বিদ্যালয় ব্যবস্থাপনা কমিটির তথ্য" desc="কমিটির সদস্য ও মোবাইল নম্বর" href="/smc" />
          <Card title="পরীক্ষার সূচি" desc="পরীক্ষার সময়সূচি" href="/exam-routine" />
          <Card title="ছুটির তালিকা" desc="২০২৭ সালের ছুটি" href="/holidays" />
          <Card title="আমার প্রোফাইল" desc="নাম, মোবাইল, ছবি ও স্বাক্ষর" href="/profile" />
        </div>
      )}

      {GENERAL_ROLES.includes(me.role) && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {me.role !== "guardian" && (
            <Card title="ছুটির দরখাস্ত" desc="ছুটির আবেদন জমা ও অবস্থা" href="/leave" />
          )}
          <Card title="নোটিশ" desc="বিদ্যালয়ের সর্বশেষ নোটিশ" href="/notices" />
          <Card title="আমার প্রোফাইল" desc="নাম, মোবাইল, ছবি ও পাসওয়ার্ড" href="/profile" />
        </div>
      )}

      {me.role === "student" && (
        <div className="mt-8 space-y-6">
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

          {!me.viaAccount && (
            <form id="pin-change" onSubmit={changePin} className="scroll-mt-28 rounded-2xl border border-amber-300 bg-amber-50 p-5">
              <h3 className="font-bold text-amber-900">{(me.mustChange || student?.mustChange) ? "প্রথম লগইনে নিজের নতুন পিন বসান" : "পিন বদলান"}</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <PasswordInput required inputMode="numeric" maxLength={6} placeholder="বর্তমান পিন" label="পিন" value={pinForm.currentPin}
                  onChange={(e) => setPinForm({ ...pinForm, currentPin: e.target.value.replace(/[^0-9০-৯]/g, "") })}
                  className="h-11 rounded-lg border px-3" />
                <PasswordInput required inputMode="numeric" maxLength={6} placeholder="নতুন ৬ ডিজিট পিন" label="পিন" value={pinForm.newPin}
                  onChange={(e) => setPinForm({ ...pinForm, newPin: e.target.value.replace(/[^0-9০-৯]/g, "") })}
                  className="h-11 rounded-lg border px-3" />
                <PasswordInput required inputMode="numeric" maxLength={6} placeholder="নতুন পিন আবার" label="পিন" value={pinForm.confirmPin}
                  onChange={(e) => setPinForm({ ...pinForm, confirmPin: e.target.value.replace(/[^0-9০-৯]/g, "") })}
                  className="h-11 rounded-lg border px-3" />
              </div>
              <button className="mt-3 rounded-lg bg-emerald-600 px-5 py-2 font-semibold text-white">পিন বদলান</button>
            </form>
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
          <StudentFunSection name={student?.profile?.name} />
          {myAttendance?.perfectAttendance && (
            <div className="mt-6 rounded-2xl bg-gradient-to-r from-green-700 to-emerald-600 p-5 text-center text-white shadow">
              <div className="text-3xl">🏆</div>
              <p className="mt-2 text-lg font-bold">
                অভিনন্দন! তুমি {["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"][Number((myAttendance.month || "").slice(5, 7)) - 1] || ""} মাসের সব কর্মদিবসে বিদ্যালয়ে উপস্থিত ছিলে।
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
          <button onClick={logoutStudent} className="rounded-lg bg-red-600 px-5 py-2 font-semibold text-white">
            লগআউট
          </button>
        </div>
      )}
    </section>
  );
}
