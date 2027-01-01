"use client";

// Admin (প্রধান শিক্ষক): প্রতি শিক্ষাবর্ষ ও পরীক্ষা অনুযায়ী ফলাফল
// প্রকাশিত/অপ্রকাশিত করা এবং প্রকাশের তারিখ-সময় নির্ধারণ।
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  RESULT_EXAMS,
  RESULT_PUBLISH_YEARS,
  formatPublishDateTime,
  isResultPublished,
  resultPublishKey,
  resultPublishMessage,
  toBengaliDigits,
} from "@/lib/result-exams";
import { toastSuccess, toastError } from "@/lib/toast";

// নির্ধারিত তারিখের ডিফল্ট: আগামীকাল সকাল ১০টা (Asia/Dhaka)
const defaultSchedule = () => {
  const now = new Date();
  const dhaka = new Date(
    now.toLocaleString("en-US", { timeZone: "Asia/Dhaka" })
  );
  dhaka.setDate(dhaka.getDate() + 1);
  const pad = (n) => String(n).padStart(2, "0");
  return {
    date: `${dhaka.getFullYear()}-${pad(dhaka.getMonth() + 1)}-${pad(dhaka.getDate())}`,
    time: "10:00",
  };
};

export default function ResultPublishControl() {
  const [entries, setEntries] = useState(null);
  const [denied, setDenied] = useState("");
  const [year, setYear] = useState(2027);
  const [savingKey, setSavingKey] = useState("");
  const [forms, setForms] = useState({});

  useEffect(() => {
    fetch("/api/result-publish")
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          setDenied(data?.message || "এটা দেখতে লগইন করতে হবে");
          return;
        }
        setEntries(data.entries || {});
      })
      .catch(() => setDenied("সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না।"));
  }, []);

  const formFor = (examValue) => {
    const key = resultPublishKey(year, examValue);
    if (forms[key]) return forms[key];
    const entry = entries?.[key];
    const fallback = defaultSchedule();
    let date = fallback.date;
    let time = fallback.time;
    if (entry?.publishAt) {
      const d = new Date(
        new Date(entry.publishAt).toLocaleString("en-US", {
          timeZone: "Asia/Dhaka",
        })
      );
      const pad = (n) => String(n).padStart(2, "0");
      date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    return { date, time, message: entry?.message || "" };
  };

  const setForm = (examValue, patch) => {
    const key = resultPublishKey(year, examValue);
    setForms((prev) => ({
      ...prev,
      [key]: { ...formFor(examValue), ...patch },
    }));
  };

  const save = async (exam, { published, publishAt, message }) => {
    const key = resultPublishKey(year, exam.value);
    setSavingKey(key);
    try {
      const res = await fetch("/api/result-publish", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year,
          examName: exam.value,
          published,
          publishAt,
          message: message || "",
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "সংরক্ষণ করা যায়নি।");
      setEntries(data.entries || {});
      toastSuccess(data.message || "সংরক্ষণ হয়েছে।");
    } catch (error) {
      toastError(error.message);
    } finally {
      setSavingKey("");
    }
  };

  if (denied) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-20 text-center">
        <p className="text-lg font-semibold text-slate-700 dark:text-slate-200">
          🔒 {denied}
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex rounded-xl bg-green-700 px-6 py-3 font-bold text-white"
        >
          লগইন করুন
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#020817]">
      <section className="bg-gradient-to-br from-green-900 via-green-700 to-emerald-600 text-white">
        <div className="mx-auto max-w-5xl px-4 py-10 md:px-6">
          <h1 className="text-3xl font-extrabold md:text-4xl">
            📢 ফলাফল প্রকাশ
          </h1>
          <p className="mt-2 max-w-2xl text-green-50">
            শিক্ষাবর্ষ ও পরীক্ষা অনুযায়ী ফলাফল প্রকাশিত বা অপ্রকাশিত রাখুন।
            অপ্রকাশিত ফলাফল শিক্ষার্থী ও সাধারণ দর্শনার্থী দেখতে পাবেন না;
            শিক্ষক ও Admin এন্ট্রি ও যাচাইয়ের জন্য সবসময় দেখতে পারবেন।
            নির্ধারিত তারিখ-সময় পার হলে ফলাফল নিজে থেকেই প্রকাশিত হবে।
          </p>
          <label className="mt-5 block max-w-xs">
            <span className="mb-1.5 block text-sm font-semibold">
              শিক্ষাবর্ষ
            </span>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="w-full rounded-xl border border-white/40 bg-white px-4 py-2.5 font-semibold text-slate-800"
              aria-label="শিক্ষাবর্ষ বেছে নিন"
            >
              {RESULT_PUBLISH_YEARS.map((y) => (
                <option key={y} value={y}>
                  {toBengaliDigits(y)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-5 px-4 py-8 md:px-6">
        {entries === null ? (
          <p className="py-10 text-center font-semibold text-slate-500">
            লোড হচ্ছে…
          </p>
        ) : (
          RESULT_EXAMS.map((exam) => {
            const key = resultPublishKey(year, exam.value);
            const entry = entries[key];
            const published = isResultPublished(year, exam.value, entries);
            const scheduled =
              !published && entry?.publishAt && new Date(entry.publishAt) > new Date();
            const form = formFor(exam.value);
            const saving = savingKey === key;
            return (
              <article
                key={exam.value}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-[#04122d] md:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {exam.label} — {toBengaliDigits(year)}
                  </h2>
                  <span
                    className={`rounded-full px-3 py-1 text-sm font-bold ${
                      published
                        ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200"
                        : scheduled
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"
                          : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200"
                    }`}
                  >
                    {published
                      ? "✅ প্রকাশিত"
                      : scheduled
                        ? `🕙 নির্ধারিত: ${formatPublishDateTime(entry.publishAt)}`
                        : "🔒 অপ্রকাশিত"}
                  </span>
                </div>

                {!published && (
                  <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
                    শিক্ষার্থীরা দেখবেন: “
                    {resultPublishMessage(year, exam.value, entries)}”
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-3">
                  {published ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        save(exam, { published: false, publishAt: null, message: form.message })
                      }
                      className="rounded-xl bg-red-600 px-5 py-2.5 font-bold text-white disabled:opacity-50"
                    >
                      অপ্রকাশিত করুন
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        save(exam, { published: true, publishAt: null, message: "" })
                      }
                      className="rounded-xl bg-green-700 px-5 py-2.5 font-bold text-white disabled:opacity-50"
                    >
                      এখনই প্রকাশ করুন
                    </button>
                  )}
                </div>

                <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 dark:border-slate-700 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                  <label className="block">
                    <span className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                      প্রকাশের তারিখ
                    </span>
                    <input
                      type="date"
                      value={form.date}
                      onChange={(e) => setForm(exam.value, { date: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                      সময় (ডিফল্ট সকাল ১০টা)
                    </span>
                    <input
                      type="time"
                      value={form.time}
                      onChange={(e) => setForm(exam.value, { time: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={saving || !form.date}
                    onClick={() =>
                      save(exam, {
                        published: false,
                        // Asia/Dhaka = UTC+6
                        publishAt: new Date(
                          `${form.date}T${form.time || "10:00"}:00+06:00`
                        ).toISOString(),
                        message: form.message,
                      })
                    }
                    className="rounded-xl bg-amber-500 px-5 py-2.5 font-bold text-white disabled:opacity-50"
                  >
                    এই সময়ে প্রকাশ নির্ধারণ করুন
                  </button>
                </div>
                <label className="mt-3 block">
                  <span className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                    বার্তা (ঐচ্ছিক — ফাঁকা রাখলে তারিখ-সময়সহ নিজে থেকে আসবে)
                  </span>
                  <input
                    type="text"
                    value={form.message}
                    maxLength={300}
                    placeholder="ফলাফল প্রকাশের কাজ চলছে। আগামী … তারিখে সকাল ১০টায় ফলাফল প্রকাশ করা হবে।"
                    onChange={(e) => setForm(exam.value, { message: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  />
                </label>
              </article>
            );
          })
        )}
        <p className="text-sm text-slate-500 dark:text-slate-400">
          ২০২৬ ও আগের ফলাফল ডিফল্টভাবে প্রকাশিত। পরের বছরগুলোর ফলাফল
          প্রকাশ না করা পর্যন্ত অপ্রকাশিত থাকবে।
        </p>
      </section>
    </main>
  );
}
