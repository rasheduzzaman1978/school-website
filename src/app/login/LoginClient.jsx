"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import { normalizeMobile, isValidMobile } from "@/lib/mobile";

const inputCls =
  "h-12 w-full rounded-xl border border-gray-300 bg-white px-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-emerald-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-white";

export default function LoginClient() {
  const router = useRouter();
  const [tab, setTab] = useState("teacher");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [student, setStudent] = useState({ studentId: "", pin: "" });

  const handleTeacherLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    const identifier = form.identifier.trim();
    // মোবাইল নম্বর হলে username লগইন, ইমেইল হলে ইমেইল লগইন (Admin দুটোতেই পারবেন)
    const res = identifier.includes("@")
      ? await authClient.signIn.email({
          email: identifier.toLowerCase(),
          password: form.password,
        })
      : isValidMobile(identifier)
        ? await authClient.signIn.username({
            username: normalizeMobile(identifier),
            password: form.password,
          })
        : { error: { message: "invalid" } };
    if (res?.error) {
      toast.error("মোবাইল নম্বর/ইমেইল বা পাসওয়ার্ড সঠিক নয়।");
      setLoading(false);
      return;
    }
    const me = await fetch("/api/me", { cache: "no-store" })
      .then((r) => r.json())
      .catch(() => null);
    if (me?.role === "disabled") {
      await authClient.signOut();
      toast.error("আপনার অ্যাকাউন্ট বন্ধ করা হয়েছে। প্রধান শিক্ষকের সঙ্গে যোগাযোগ করুন।");
      setLoading(false);
      return;
    }
    toast.success("লগইন সফল হয়েছে।");
    router.replace("/dashboard");
    router.refresh();
  };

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
              <input required aria-label="পাসওয়ার্ড" type="password" autoComplete="current-password" placeholder="পাসওয়ার্ড লিখুন" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputCls} />
            </div>
            <button disabled={loading} className="h-12 w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 font-bold text-white shadow-lg shadow-emerald-600/30 transition hover:brightness-110 disabled:opacity-50">
              {loading ? "অপেক্ষা করুন…" : "লগইন করুন"}
            </button>
            <p className="text-center text-sm text-slate-500">
              শিক্ষকের অ্যাকাউন্ট প্রধান শিক্ষক (Admin) তৈরি করে দেবেন।
            </p>
          </form>
        ) : (
          <form onSubmit={handleStudentLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">শিক্ষার্থীর আইডি <span className="text-red-500">*</span></label>
              <input required aria-label="শিক্ষার্থীর আইডি" inputMode="numeric" placeholder="যেমন: ২০২৬০০০১ বা ২৬১" value={student.studentId}
                onChange={(e) => setStudent({ ...student, studentId: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">৬ ডিজিট পিন <span className="text-red-500">*</span></label>
              <input required aria-label="৬ ডিজিট পিন" type="password" inputMode="numeric" maxLength={6} placeholder="••••••" value={student.pin}
                onChange={(e) => setStudent({ ...student, pin: e.target.value.replace(/[^0-9০-৯]/g, "") })} className={inputCls} />
            </div>
            <button disabled={loading} className="h-12 w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 font-bold text-white shadow-lg shadow-emerald-600/30 transition hover:brightness-110 disabled:opacity-50">
              {loading ? "অপেক্ষা করুন…" : "লগইন করুন"}
            </button>
            <p className="text-center text-sm text-slate-500">
              পিন শ্রেণি শিক্ষকের কাছ থেকে নিন। পিন ভুলে গেলে শিক্ষককে জানান।
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
