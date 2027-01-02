"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import { normalizeMobile, isValidMobile } from "@/lib/mobile";
import { toBengaliDigits, normalizePasswordDigits } from "@/lib/studentId";
import PasswordInput from "@/components/PasswordInput";

const inputCls =
  "h-12 w-full rounded-xl border border-gray-300 bg-white px-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-emerald-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-white";

export default function LoginClient() {
  const router = useRouter();
  const [tab, setTab] = useState("teacher");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [student, setStudent] = useState({ studentId: "", pin: "" });
  const [foundStudent, setFoundStudent] = useState(null);
  const [idleMessage, setIdleMessage] = useState(false);

  // নিষ্ক্রিয় থাকায় অটোমেটিক লগআউট হলে কারণ জানানো
  useEffect(() => {
    const reason = new URLSearchParams(window.location.search).get("reason");
    if (reason === "idle" || reason === "logout") {
      setIdleMessage(reason);
    }
  }, []);

  const handleTeacherLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    const identifier = form.identifier.trim();
    // পাসওয়ার্ডের বাংলা সংখ্যা ইংরেজিতে বদলে যাচাই (১১২২৩৩৪৪ = 11223344)
    const password = normalizePasswordDigits(form.password);
    const attempt = (pw) =>
      identifier.includes("@")
        ? authClient.signIn.email({ email: identifier.toLowerCase(), password: pw })
        : isValidMobile(identifier)
          ? authClient.signIn.username({ username: normalizeMobile(identifier), password: pw })
          : Promise.resolve({ error: { message: "invalid" } });
    // মোবাইল নম্বর হলে username লগইন, ইমেইল হলে ইমেইল লগইন (Admin দুটোতেই পারবেন)
    let res = await attempt(password);
    // পুরনো অ্যাকাউন্টে পাসওয়ার্ড বাংলা সংখ্যায় বসানো থাকলে মূল লেখাটাও চেষ্টা
    if (res?.error && password !== form.password) res = await attempt(form.password);
    // তবু না হলে সার্ভারে মোবাইল/পাসওয়ার্ডের বাংলা-ইংরেজি সব রূপ মিলিয়ে
    // দেখা হবে (পুরনো অ্যাকাউন্টে মোবাইল বাংলা সংখ্যায় থাকলেও চলবে)
    let fallbackMessage = "";
    if (res?.error) {
      const fallback = await fetch("/api/teacher-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password: form.password }),
      }).catch(() => null);
      if (fallback?.ok) res = {};
      else {
        const data = await fallback?.json().catch(() => null);
        if (data?.message) fallbackMessage = data.message;
      }
    }
    if (res?.error) {
      toast.error(fallbackMessage || "মোবাইল নম্বর/ইমেইল বা পাসওয়ার্ড সঠিক নয়।");
      setLoading(false);
      return;
    }
    await fetch("/api/me/normalize-identity", { method: "POST" }).catch(() => null);
    const me = await fetch("/api/me", { cache: "no-store" })
      .then((r) => r.json())
      .catch(() => null);
    if (me?.role === "disabled") {
      await authClient.signOut();
      toast.error("আপনার অ্যাকাউন্ট বন্ধ করা হয়েছে। প্রধান শিক্ষকের সঙ্গে যোগাযোগ করুন।");
      setLoading(false);
      return;
    }
    if (me?.mustChangePassword) {
      toast.info("প্রথমে নিজের নতুন পাসওয়ার্ড বসান।");
      router.replace("/change-password");
      router.refresh();
      return;
    }
    toast.success("লগইন সফল হয়েছে।");
    router.replace("/dashboard");
    router.refresh();
  };

  // Google দিয়ে লগইন (শুধু NEXT_PUBLIC_GOOGLE_LOGIN=1 থাকলে বাটন দেখাবে)
  const handleGoogleLogin = async () => {
    setLoading(true);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/dashboard",
    });
    if (error) {
      toast.error("Google দিয়ে লগইন করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।");
      setLoading(false);
    }
  };

  // ধাপ ১: আইডি মিললে নাম দেখিয়ে নিশ্চিত করা
  const handleStudentLookup = async (e) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/student-lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId: student.studentId }),
    });
    const data = await res.json().catch(() => null);
    setLoading(false);
    if (!res.ok || !data?.student) {
      toast.error(data?.message || "এই আইডিতে কোনো শিক্ষার্থী পাওয়া যায়নি। আইডিটি আবার দেখুন।");
      return;
    }
    setFoundStudent(data.student);
    setStudent({ studentId: data.student.studentId, pin: "" });
  };

  // ধাপ ২: পিন দিয়ে লগইন
  const handleStudentLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/student-pin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(student),
    });
    const data = await res.json().catch(() => null);
    setLoading(false);
    if (!res.ok) {
      toast.error(data?.message || "আইডি বা পিন সঠিক নয়।");
      return;
    }
    toast.success("লগইন সফল হয়েছে।");
    router.replace("/dashboard");
    router.refresh();
  };

  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-700 to-teal-600 px-4 py-10">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-amber-300/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl" />
      <div className="relative w-full max-w-md rounded-3xl border-t-8 border-amber-400 bg-white/95 p-6 shadow-2xl backdrop-blur dark:bg-slate-900/95 sm:p-8">
        <div className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="বিদ্যালয়ের লোগো" className="mx-auto h-20 w-20 rounded-full border-4 border-amber-400 object-cover shadow-lg" />
          <p className="mt-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300">গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়</p>
          <h1 className="mt-1 text-3xl font-extrabold text-gray-900 dark:text-white">লগইন</h1>
        </div>
        {idleMessage && (
          <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-center text-sm font-semibold text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
            {idleMessage === "logout"
              ? "সফলভাবে লগআউট হয়েছে। আবার লগইন করুন।"
              : "অনেকক্ষণ নিষ্ক্রিয় থাকায় নিরাপত্তার জন্য অটোমেটিক লগআউট হয়েছে। আবার লগইন করুন।"}
          </p>
        )}
        <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-white/[0.06]">
          <button
            type="button"
            onClick={() => setTab("teacher")}
            className={`rounded-lg py-2.5 font-semibold ${tab === "teacher" ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow" : "text-slate-600 dark:text-zinc-300"}`}
          >
            শিক্ষক / Admin
          </button>
          <button
            type="button"
            onClick={() => setTab("student")}
            className={`rounded-lg py-2.5 font-semibold ${tab === "student" ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow" : "text-slate-600 dark:text-zinc-300"}`}
          >
            শিক্ষার্থী
          </button>
        </div>

        {tab === "teacher" ? (
          <form onSubmit={handleTeacherLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">মোবাইল নম্বর / ইমেইল <span className="text-red-500">*</span></label>
              <input required aria-label="মোবাইল নম্বর বা ইমেইল" autoComplete="username" placeholder="মোবাইল নম্বর (শিক্ষক) বা ইমেইল (Admin)" value={form.identifier}
                onChange={(e) => setForm({ ...form, identifier: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">পাসওয়ার্ড <span className="text-red-500">*</span></label>
              <PasswordInput required aria-label="পাসওয়ার্ড" autoComplete="current-password" placeholder="পাসওয়ার্ড লিখুন" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputCls} />
            </div>
            <div className="text-right">
              <Link href="/forgot-password" className="text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-300">
                পাসওয়ার্ড ভুলে গেছেন?
              </Link>
            </div>
            <button disabled={loading} className="h-12 w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 font-bold text-white shadow-lg shadow-emerald-600/30 transition hover:brightness-110 disabled:opacity-50">
              {loading ? "অপেক্ষা করুন…" : "লগইন করুন"}
            </button>
            {process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1" && (
              <>
                <div className="flex items-center gap-3 text-sm text-slate-400">
                  <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
                  অথবা
                  <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
                </div>
                <button type="button" disabled={loading} onClick={handleGoogleLogin}
                  className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-100 dark:hover:bg-white/[0.08]">
                  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
                    <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
                    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
                    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
                    <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
                  </svg>
                  Google দিয়ে লগইন করুন
                </button>
              </>
            )}
            <p className="text-center text-sm text-slate-500">
              শিক্ষকের অ্যাকাউন্ট প্রধান শিক্ষক (Admin) তৈরি করে দেবেন।
            </p>
          </form>
        ) : (
          !foundStudent ? (
          <form onSubmit={handleStudentLookup} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">শিক্ষার্থীর আইডি <span className="text-red-500">*</span></label>
              <input required aria-label="শিক্ষার্থীর আইডি" inputMode="numeric" placeholder="যেমন: ২০২৬০০০১ বা ২৬১" value={student.studentId}
                onChange={(e) => setStudent({ ...student, studentId: e.target.value })} className={inputCls} />
            </div>
            <button disabled={loading} className="h-12 w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 font-bold text-white shadow-lg shadow-emerald-600/30 transition hover:brightness-110 disabled:opacity-50">
              {loading ? "খোঁজা হচ্ছে…" : "পরবর্তী ধাপ"}
            </button>
            <p className="text-center text-sm text-slate-500">
              আইডি দিলে আপনার নাম দেখা যাবে, তারপর পিন দিয়ে লগইন করুন।
            </p>
          </form>
          ) : (
          <form onSubmit={handleStudentLogin} className="mt-6 space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-amber-50 px-5 py-4 text-center dark:border-emerald-500/30 dark:from-emerald-500/10 dark:to-amber-500/10">
              <p className="text-sm text-slate-500 dark:text-zinc-300">আপনি কি</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-800 dark:text-emerald-200">{foundStudent.name}?</p>
              <p className="mt-1 text-sm font-medium text-slate-600 dark:text-zinc-300">
                {foundStudent.currentClass} শ্রেণি
                {foundStudent.currentSection ? ` · শাখা: ${foundStudent.currentSection === "প্রযোজ্য নয়" ? "—" : foundStudent.currentSection}` : ""}
                {foundStudent.currentRoll !== "" ? ` · রোল: ${toBengaliDigits(foundStudent.currentRoll)}` : ""}
                {` · আইডি: ${toBengaliDigits(foundStudent.studentId)}`}
              </p>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">৬ ডিজিট পিন <span className="text-red-500">*</span></label>
              <PasswordInput required autoFocus aria-label="৬ ডিজিট পিন" label="পিন" inputMode="numeric" maxLength={6} placeholder="••••••" value={student.pin}
                onChange={(e) => setStudent({ ...student, pin: e.target.value.replace(/[^0-9০-৯]/g, "") })} className={inputCls} />
            </div>
            <button disabled={loading} className="h-12 w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 font-bold text-white shadow-lg shadow-emerald-600/30 transition hover:brightness-110 disabled:opacity-50">
              {loading ? "অপেক্ষা করুন…" : "হ্যাঁ, লগইন করুন"}
            </button>
            <button type="button" onClick={() => { setFoundStudent(null); setStudent({ studentId: "", pin: "" }); }}
              className="h-11 w-full rounded-xl border border-slate-300 font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/[0.04]">
              না, আমি নই — আইডি বদলান
            </button>
            <p className="text-center text-sm text-slate-500">
              পিন শ্রেণি শিক্ষকের কাছ থেকে নিন। পিন ভুলে গেলে শিক্ষককে জানান।
            </p>
          </form>
          )
        )}
      </div>
    </section>
  );
}
