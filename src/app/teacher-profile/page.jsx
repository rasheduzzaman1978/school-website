"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const DAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার"];
const PERIOD_LABELS = ["১ম পিরিয়ড", "২য় পিরিয়ড", "৩য় পিরিয়ড", "৪র্থ পিরিয়ড", "৫ম পিরিয়ড", "৬ষ্ঠ পিরিয়ড"];
const FIELD_LABELS = {
  name: "নাম", designation: "পদবি", qualification: "শিক্ষাগত যোগ্যতা",
  subjects: "পাঠদানের মূল বিষয়", trainingSubjects: "প্রশিক্ষণের বিষয়",
  experience: "অভিজ্ঞতা", phone: "মোবাইল", email: "ইমেইল", bio: "সংক্ষিপ্ত পরিচিতি",
  birthDate: "জন্ম তারিখ", firstJoining: "শিক্ষকতায় প্রথম যোগদান",
  currentPostJoining: "বর্তমান পদে যোগদান", schoolJoining: "বর্তমান বিদ্যালয়ে যোগদান",
  retirementDate: "এলপিআর-এর তারিখ", routine: "ক্লাস রুটিন", periodTimes: "পিরিয়ডের সময়",
};

const bnDateTime = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  const bn = (s) => String(s).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯"[c]);
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka", day: "2-digit", month: "2-digit", year: "numeric",
  }).format(d).replace(/\//g, "-");
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit", hour12: true,
  }).format(d);
  const period = { AM: "সকাল", PM: "বিকাল" }[time.slice(-2)] || "";
  return `${bn(date)}, ${period} ${bn(time.slice(0, -3))}`;
};

const emptyRoutine = () => DAYS.map((day) => ({ day, subjects: Array(6).fill("—") }));

export default function TeacherProfilePage() {
  const [state, setState] = useState({ loading: true });
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const load = async () => {
    const res = await fetch("/api/teacher-profiles", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setState({ loading: false, error: data.message || "লগইন করুন।" });
      return;
    }
    setState({ loading: false, ...data });
    const first = data.role === "admin" ? data.teachers?.[1] || data.teachers?.[0] : data.own;
    if (first) selectTeacher(first);
  };

  const selectTeacher = (t) => {
    setSelectedId(t.id);
    setForm({
      ...t,
      routine: DAYS.map((day) => {
        const row = (t.routine || []).find((r) => r.day === day);
        return { day, subjects: Array.from({ length: 6 }, (_, i) => row?.subjects?.[i] || "—") };
      }),
      periodTimes: Array.from({ length: 6 }, (_, i) => t.periodTimes?.[i] || ""),
    });
    setMessage("");
  };

  useEffect(() => { load(); }, []);

  const decide = async (requestId, action) => {
    const res = await fetch("/api/teacher-profiles/decide", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, action }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(data.message || "");
    if (res.ok) load();
  };

  const save = async () => {
    setSaving(true); setMessage("");
    const res = await fetch("/api/teacher-profiles", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, teacherId: selectedId }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    setMessage(data.message || (res.ok ? "তথ্য হালনাগাদ হয়েছে।" : "সংরক্ষণ হয়নি।"));
    if (res.ok) load();
  };

  if (state.loading) return <main className="p-8 text-center">লোড হচ্ছে…</main>;
  if (state.error) {
    return (
      <main className="mx-auto max-w-xl p-8 text-center">
        <p className="mb-4 font-semibold">{state.error}</p>
        <Link href="/login" className="rounded-lg bg-emerald-700 px-4 py-2 font-bold text-white">লগইন করুন</Link>
      </main>
    );
  }
  const isAdmin = state.role === "admin";
  if (!isAdmin && !state.own) {
    return (
      <main className="mx-auto max-w-xl p-8 text-center">
        <h1 className="mb-3 text-xl font-bold">আমার তথ্য ও রুটিন</h1>
        <p>আপনার অ্যাকাউন্টের নাম বা মোবাইলের সঙ্গে শিক্ষক তালিকার কারও মিল পাওয়া যায়নি। প্রধান শিক্ষককে বলুন অ্যাকাউন্টের নাম বা মোবাইল তালিকার সঙ্গে মিলিয়ে দিতে।</p>
      </main>
    );
  }

  const inputCls = "w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900";
  const textFields = [
    "qualification", "subjects", "trainingSubjects", "experience", "phone", "email",
    "birthDate", "firstJoining", "currentPostJoining", "schoolJoining", "retirementDate",
  ];

  return (
    <main className="mx-auto max-w-5xl px-3 py-6 sm:px-5">
      <h1 className="mb-1 text-2xl font-extrabold text-emerald-900 dark:text-emerald-300">
        {isAdmin ? "শিক্ষক তথ্য ব্যবস্থাপনা" : "আমার তথ্য ও রুটিন"}
      </h1>
      <p className="mb-5 text-sm text-slate-600 dark:text-slate-300">
        {isAdmin
          ? "সব শিক্ষকের তথ্য ও রুটিন বদলাতে পারবেন। কে কখন আপডেট করেছেন তা নিচে দেখা যাবে।"
          : "শুধু নিজের তথ্য ও নিজের ক্লাস রুটিন বদলাতে পারবেন। প্রধান শিক্ষক অনুমোদন করলে শিক্ষক পেজে দেখা যাবে।"}
      </p>

      {isAdmin && (
        <label className="mb-5 block max-w-md">
          <span className="mb-1 block font-bold">শিক্ষক বেছে নিন</span>
          <select
            className={inputCls} value={selectedId || ""}
            onChange={(e) => {
              const t = state.teachers.find((x) => x.id === Number(e.target.value));
              if (t) selectTeacher(t);
            }}
          >
            {state.teachers.map((t) => (
              <option key={t.id} value={t.id}>{t.name} — {t.designation}</option>
            ))}
          </select>
        </label>
      )}

      {!isAdmin && state.pending && (
        <p className="mb-5 rounded-xl bg-amber-100 px-4 py-3 font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
          ⏳ আপনার হালনাগাদ অনুমোদনের অপেক্ষায় আছে (জমা: {bnDateTime(state.pending.submittedAt)})। অনুমোদন না হওয়া পর্যন্ত শিক্ষক পেজে আগের তথ্যই দেখাবে।
        </p>
      )}

      {isAdmin && state.pending?.length > 0 && (
        <section className="mb-6 rounded-2xl border-2 border-amber-400 bg-white p-4 shadow dark:bg-zinc-900 sm:p-6">
          <h2 className="mb-3 text-lg font-bold">⏳ অনুমোদনের অপেক্ষায় ({state.pending.length}টি)</h2>
          <div className="space-y-4">
            {state.pending.map((r) => (
              <div key={r.id} className="rounded-xl bg-amber-50 p-4 dark:bg-zinc-800">
                <p className="font-bold">{r.teacherName}</p>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  জমা দিয়েছেন: {r.submittedByName} · {bnDateTime(r.submittedAt)} · বদল: {(r.fields || []).map((f) => FIELD_LABELS[f] || f).join(", ")}
                </p>
                <ul className="mt-2 list-inside list-disc text-sm">
                  {Object.entries(r.updates || {})
                    .filter(([k]) => FIELD_LABELS[k] && k !== "routine" && k !== "periodTimes")
                    .map(([k, v]) => <li key={k}>{FIELD_LABELS[k]}: {String(v) || "—"}</li>)}
                  {r.updates?.routine && <li>ক্লাস রুটিন বদলানো হয়েছে</li>}
                  {r.updates?.periodTimes && <li>পিরিয়ডের সময়: {r.updates.periodTimes.join(" · ")}</li>}
                </ul>
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => decide(r.id, "approve")}
                    className="rounded-lg bg-emerald-700 px-4 py-2 font-bold text-white hover:bg-emerald-800">✅ অনুমোদন করুন</button>
                  <button type="button" onClick={() => decide(r.id, "reject")}
                    className="rounded-lg bg-red-600 px-4 py-2 font-bold text-white hover:bg-red-700">✕ বাতিল করুন</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {form && (
        <section className="rounded-2xl bg-white p-4 shadow dark:bg-zinc-900 sm:p-6">
          <h2 className="mb-4 text-lg font-bold">{form.name} <span className="text-sm font-medium text-slate-500">({form.designation})</span></h2>
          {isAdmin && (
            <div className="mb-4 grid gap-4 sm:grid-cols-2">
              {["name", "designation"].map((f) => (
                <label key={f} className="block">
                  <span className="mb-1 block text-sm font-bold">{FIELD_LABELS[f]}</span>
                  <input className={inputCls} value={form[f] || ""}
                    onChange={(e) => setForm({ ...form, [f]: e.target.value })} />
                </label>
              ))}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {textFields.map((f) => (
              <label key={f} className="block">
                <span className="mb-1 block text-sm font-bold">{FIELD_LABELS[f]}</span>
                <input className={inputCls} value={form[f] || ""}
                  onChange={(e) => setForm({ ...form, [f]: e.target.value })} />
              </label>
            ))}
          </div>
          <label className="mt-4 block">
            <span className="mb-1 block text-sm font-bold">{FIELD_LABELS.bio}</span>
            <textarea className={inputCls} rows={3} value={form.bio || ""}
              onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          </label>

          <h3 className="mb-2 mt-7 text-base font-bold">ক্লাস রুটিন — বিষয় ও সময়</h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className="border border-slate-300 bg-emerald-700 p-2 text-white">বার</th>
                  {PERIOD_LABELS.map((label, i) => (
                    <th key={label} className="border border-slate-300 bg-emerald-700 p-2 text-white">
                      {label}
                      <input
                        aria-label={`${label}-এর সময়`}
                        className="mt-1 w-full rounded bg-white px-1 py-0.5 text-center text-xs font-normal text-slate-800"
                        value={form.periodTimes[i] || ""}
                        onChange={(e) => {
                          const periodTimes = [...form.periodTimes];
                          periodTimes[i] = e.target.value;
                          setForm({ ...form, periodTimes });
                        }}
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {form.routine.map((row, r) => (
                  <tr key={row.day}>
                    <td className="border border-slate-300 p-2 text-center font-semibold">{row.day}</td>
                    {row.subjects.map((subj, c) => (
                      <td key={c} className="border border-slate-300 p-1">
                        <input
                          aria-label={`${row.day} ${PERIOD_LABELS[c]}`}
                          className="w-full rounded px-1 py-1 text-center dark:bg-zinc-900"
                          value={subj}
                          onChange={(e) => {
                            const routine = form.routine.map((x) => ({ ...x, subjects: [...x.subjects] }));
                            routine[r].subjects[c] = e.target.value;
                            setForm({ ...form, routine });
                          }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-slate-500">ক্লাস না থাকলে “—” রাখুন। সময় বাংলা বা ইংরেজি সংখ্যায় লেখা যাবে (যেমন: ১২:০০-১২:৪০)।</p>

          {message && <p className="mt-4 font-semibold text-emerald-700 dark:text-emerald-300">{message}</p>}
          <button type="button" onClick={save} disabled={saving}
            className="mt-5 rounded-xl bg-emerald-700 px-6 py-2.5 font-bold text-white hover:bg-emerald-800 disabled:opacity-60">
            {saving ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}
          </button>
        </section>
      )}

      {isAdmin && (
        <section className="mt-6 rounded-2xl bg-white p-4 shadow dark:bg-zinc-900 sm:p-6">
          <h2 className="mb-3 text-lg font-bold">🕘 হালনাগাদের ইতিহাস</h2>
          {state.audit?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr className="bg-emerald-700 text-white">
                    <th className="border border-slate-300 p-2 text-left">শিক্ষক</th>
                    <th className="border border-slate-300 p-2 text-left">কে আপডেট করেছেন</th>
                    <th className="border border-slate-300 p-2 text-left">কী বদলেছে</th>
                    <th className="border border-slate-300 p-2 text-left">তারিখ ও সময়</th>
                  </tr>
                </thead>
                <tbody>
                  {state.audit.map((a) => (
                    <tr key={a.id} className="even:bg-slate-50 dark:even:bg-zinc-800">
                      <td className="border border-slate-300 p-2">{a.teacherName}</td>
                      <td className="border border-slate-300 p-2">
                        {a.updatedByName} ({a.updatedByRole === "admin" ? "Admin" : "সহকারী শিক্ষক"})
                      </td>
                      <td className="border border-slate-300 p-2">
                        {{ submit: "জমা — ", approve: "অনুমোদন — ", reject: "বাতিল — ", direct: "" }[a.action] || ""}
                        {(a.fields || []).map((f) => FIELD_LABELS[f] || f).join(", ")}
                      </td>
                      <td className="border border-slate-300 p-2">{bnDateTime(a.at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-slate-600 dark:text-slate-300">এখনো কেউ তথ্য হালনাগাদ করেননি।</p>
          )}
        </section>
      )}
    </main>
  );
}
