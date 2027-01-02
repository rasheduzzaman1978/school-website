"use client";

// Admin প্রিভিউ: শিক্ষার্থীর ড্যাশবোর্ড ঠিক যেমন শিক্ষার্থী দেখে।
// প্রধান খোঁজ: শিক্ষার্থী আইডি (২৬১ লিখলেই চলবে) ও অভিভাবকের মোবাইল;
// নাম দিয়ে খোঁজা বিকল্প। শুধু দেখা যাবে — PIN বদল/ছুটির আবেদন নয়।

import { useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import StudentDashboardView from "@/components/StudentDashboardView";
import {
  toBengaliDigits,
  formatStudentId,
  normalizeStudentId,
  isStudentIdTooLong,
  STUDENT_ID_TOO_LONG_MESSAGE,
} from "@/lib/studentId";
import { isValidMobile, MOBILE_ERROR_MESSAGE } from "@/lib/mobile";
import { CLASS_OPTIONS } from "@/lib/classes";

const inputCls =
  "h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-lg outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 dark:border-white/15 dark:bg-white/[0.04] dark:text-white";
const btnCls =
  "h-12 shrink-0 rounded-xl bg-emerald-600 px-6 font-bold text-white shadow transition hover:bg-emerald-700 disabled:opacity-60";

export default function StudentPreviewPage() {
  const [idInput, setIdInput] = useState("");
  const [mobileInput, setMobileInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [rollInput, setRollInput] = useState("");
  const [matches, setMatches] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadPreview = async (studentId) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/student-preview?studentId=${encodeURIComponent(studentId)}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.profile) {
        toast.error(data?.message || "শিক্ষার্থী পাওয়া যায়নি।");
        return;
      }
      setPreview(data);
      setMatches(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error("সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না।");
    } finally {
      setLoading(false);
    }
  };

  const searchById = (e) => {
    e.preventDefault();
    if (isStudentIdTooLong(idInput)) return toast.error(STUDENT_ID_TOO_LONG_MESSAGE);
    const studentId = normalizeStudentId(idInput);
    if (!studentId)
      return toast.error("সঠিক শিক্ষার্থী আইডি দিন (যেমন: ২৬১ বা ২০২৬০০০১)।");
    loadPreview(studentId);
  };

  const searchList = async (params, emptyMessage) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/student-preview?${params}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) return toast.error(data?.message || "খোঁজা যায়নি।");
      const students = data.students || [];
      if (students.length === 0) {
        setMatches([]);
        return toast.error(emptyMessage);
      }
      if (students.length === 1) return loadPreview(students[0].studentId);
      setMatches(students);
      setPreview(null);
    } catch {
      toast.error("সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না।");
    } finally {
      setLoading(false);
    }
  };

  const searchByMobile = (e) => {
    e.preventDefault();
    if (!isValidMobile(mobileInput)) return toast.error(MOBILE_ERROR_MESSAGE);
    searchList(
      new URLSearchParams({ mobile: mobileInput }),
      "এই মোবাইল নম্বরে কোনো শিক্ষার্থী পাওয়া যায়নি।"
    );
  };

  const searchByName = (e) => {
    e.preventDefault();
    if (!nameInput.trim() && !classFilter)
      return toast.error("শিক্ষার্থীর নাম লিখুন অথবা শ্রেণি বেছে নিন।");
    const params = new URLSearchParams();
    if (nameInput.trim()) params.set("q", nameInput.trim());
    if (classFilter) params.set("class", classFilter);
    if (sectionFilter) params.set("section", sectionFilter);
    if (rollInput.trim()) params.set("roll", rollInput.trim());
    searchList(params, "কোনো শিক্ষার্থী পাওয়া যায়নি।");
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="rounded-3xl bg-gradient-to-r from-emerald-800 via-emerald-600 to-teal-500 p-6 shadow-lg sm:p-8">
        <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
          শিক্ষার্থী ড্যাশবোর্ড দেখুন
        </h1>
        <p className="mt-2 font-medium text-emerald-50">
          আইডি বা অভিভাবকের মোবাইল নম্বর দিয়ে খুঁজুন — শিক্ষার্থী তার
          ড্যাশবোর্ড যেমন দেখে, ঠিক তেমনই দেখতে পাবেন।
        </p>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <form
          onSubmit={searchById}
          className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/60 p-5 shadow-sm dark:border-emerald-800 dark:bg-emerald-950/20"
        >
          <label className="mb-2 block text-lg font-bold text-emerald-900 dark:text-emerald-100">
            🔎 শিক্ষার্থী আইডি দিয়ে খুঁজুন
          </label>
          <div className="flex gap-2">
            <input
              value={idInput}
              onChange={(e) => setIdInput(e.target.value)}
              inputMode="numeric"
              placeholder="যেমন: ২৬১ বা ২০২৬০০০১"
              className={inputCls}
            />
            <button disabled={loading} className={btnCls}>
              খুঁজুন
            </button>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">
            সংক্ষেপে লিখলেও চলবে — ২৬১ লিখলে ২০২৬০০০১ বোঝাবে। বাংলা বা
            ইংরেজি সংখ্যা দুটোই চলবে।
          </p>
        </form>

        <form
          onSubmit={searchByMobile}
          className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/60 p-5 shadow-sm dark:border-emerald-800 dark:bg-emerald-950/20"
        >
          <label className="mb-2 block text-lg font-bold text-emerald-900 dark:text-emerald-100">
            📱 অভিভাবকের মোবাইল নম্বর দিয়ে খুঁজুন
          </label>
          <div className="flex gap-2">
            <input
              value={mobileInput}
              onChange={(e) => setMobileInput(e.target.value)}
              inputMode="tel"
              placeholder="যেমন: ০১৭১৬৬৫১৯৪৬"
              className={inputCls}
            />
            <button disabled={loading} className={btnCls}>
              খুঁজুন
            </button>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">
            পিতা বা মাতার নম্বর — ১১ ডিজিট। একই নম্বরে ভাইবোন থাকলে তালিকা
            থেকে বেছে নিতে হবে।
          </p>
        </form>
      </div>

      <form
        onSubmit={searchByName}
        className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/[0.04]"
      >
        <label className="mb-2 block font-bold text-slate-800 dark:text-zinc-100">
          অথবা নাম দিয়ে খুঁজুন
        </label>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto]">
          <input
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="শিক্ষার্থীর নাম"
            className={inputCls}
          />
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className={inputCls}
          >
            <option value="">সব শ্রেণি</option>
            {CLASS_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className={inputCls}
          >
            <option value="">সব শাখা</option>
            <option value="ক">ক</option>
            <option value="খ">খ</option>
            <option value="প্রযোজ্য নয়">প্রযোজ্য নয়</option>
          </select>
          <input
            value={rollInput}
            onChange={(e) => setRollInput(e.target.value)}
            inputMode="numeric"
            placeholder="রোল"
            className={`${inputCls} sm:w-24`}
          />
          <button disabled={loading} className={btnCls}>
            খুঁজুন
          </button>
        </div>
      </form>

      {loading && <p className="mt-6 text-center">খোঁজা হচ্ছে…</p>}

      {matches && matches.length > 0 && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
          <h2 className="font-bold">
            {toBengaliDigits(matches.length)} জন শিক্ষার্থী পাওয়া গেছে — যার
            ড্যাশবোর্ড দেখবেন তাকে বেছে নিন
          </h2>
          <ul className="mt-3 divide-y divide-slate-100 dark:divide-white/10">
            {matches.map((s) => (
              <li key={s.studentId}>
                <button
                  onClick={() => loadPreview(s.studentId)}
                  className="flex w-full items-center gap-4 rounded-xl px-3 py-3 text-left transition hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                >
                  {s.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.photo} alt="" className="h-14 w-11 shrink-0 rounded-lg object-cover ring-2 ring-emerald-500/60" />
                  ) : (
                    <span className="flex h-14 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-2xl dark:bg-white/10">👤</span>
                  )}
                  <span>
                    <span className="block font-bold text-slate-900 dark:text-white">{s.name}</span>
                    <span className="block text-sm text-slate-600 dark:text-zinc-400">
                      আইডি: {formatStudentId(s.studentId)} · শ্রেণি: {s.currentClass} · শাখা:{" "}
                      {s.currentSection === "প্রযোজ্য নয়" ? "—" : s.currentSection} · রোল:{" "}
                      {toBengaliDigits(s.currentRoll ?? "")}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {preview?.profile && (
        <div className="mt-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 dark:border-amber-800 dark:bg-amber-950/30">
            <p className="font-bold text-amber-900 dark:text-amber-100">
              👁️ Admin প্রিভিউ — {preview.profile.name}-এর ড্যাশবোর্ড দেখছেন
              <span className="block text-sm font-medium">
                এটি শুধু দেখার জন্য; শিক্ষার্থীর হয়ে PIN বদল বা ছুটির আবেদন
                করা যাবে না।
              </span>
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPreview(null)}
                className="rounded-lg bg-amber-600 px-4 py-2 font-semibold text-white"
              >
                অন্য শিক্ষার্থী দেখুন
              </button>
              <Link
                href="/dashboard"
                className="rounded-lg border border-amber-600 px-4 py-2 font-semibold text-amber-800 dark:text-amber-200"
              >
                Admin ড্যাশবোর্ডে ফিরুন
              </Link>
            </div>
          </div>
          <p className="mb-4 text-lg font-medium text-slate-700 dark:text-zinc-300">
            স্বাগতম, {preview.profile.name}
          </p>
          <StudentDashboardView student={preview} />
        </div>
      )}
    </section>
  );
}
