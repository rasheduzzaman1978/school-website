"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { PageLoader, Spinner } from "@/components/Loader";
import { toastInfo } from "@/lib/toast";
import DpeWatermark from "@/components/DpeWatermark";
import {
  CLASS_OPTIONS,
  SECTIONS,
  STUDENT_ID_TOO_LONG_MESSAGE,
  apiFetch,
  canonicalStudentId,
  classDisplayLabel,
  classLabel,
  extractStudents,
  formatStudentId,
  isStudentIdTooLong,
  normalizeDigits,
  normalizeGender,
  toBengaliDigits,
} from "@/app/student-info/shared";

const TITLES = {
  testimonial: "প্রশংসাপত্র",
  certificate: "প্রত্যয়নপত্র",
  transfer: "ছাড়পত্র",
};

const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-green-600 dark:border-slate-600 dark:bg-slate-800 dark:text-white";
const labelCls =
  "mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200";

const bengaliDate = (date = new Date()) =>
  new Intl.DateTimeFormat("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(date);

export default function CertificateGenerator({ type }) {
  const title = TITLES[type] || "সনদপত্র";
  const { data: session, isPending } = authClient.useSession();

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");

  const [form, setForm] = useState({
    studentId: "",
    name: "",
    gender: "ছেলে",
    fatherName: "",
    motherName: "",
    currentClass: "পঞ্চম",
    currentSection: "ক",
    currentRoll: "",
    academicYear: toBengaliDigits(new Date().getFullYear()),
    admissionYear: "",
  });

  const [extra, setExtra] = useState({
    refNo: `গমসপ্রাবি/${title}/${toBengaliDigits(new Date().getFullYear())}/`,
    date: bengaliDate(),
    conduct: "উত্তম",
    remarks: "",
    purpose: "",
    leavingDate: bengaliDate(),
    leavingReason: "অভিভাবকের আবেদনের প্রেক্ষিতে",
    studiedUpTo: "",
  });

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const setEx = (key) => (e) => setExtra({ ...extra, [key]: e.target.value });

  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { ok, data } = await apiFetch("");
      if (cancelled) return;
      setLoading(false);
      if (ok) setStudents(extractStudents(data));
      else setLoadError("শিক্ষার্থীর তালিকা আনা যাচ্ছে না। হাতে লিখে তথ্য বসাতে পারবেন।");
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    const qId = canonicalStudentId(q);
    const qNorm = normalizeDigits(q).replace(/[-\s]/g, "");
    return students
      .filter((s) => {
        const idNorm = String(s.studentId || "").replace(/[-\s]/g, "");
        return (
          canonicalStudentId(s.studentId) === qId ||
          (qNorm && idNorm.includes(qNorm)) ||
          String(s.name || "").includes(q)
        );
      })
      .slice(0, 10);
  }, [query, students]);

  const selectStudent = (s) => {
    setForm({
      studentId: formatStudentId(s.studentId),
      name: s.name || "",
      gender: normalizeGender(s.gender) || "ছেলে",
      fatherName: s.fatherName || "",
      motherName: s.motherName || "",
      currentClass: classLabel(s.currentClass) || "পঞ্চম",
      currentSection: s.currentSection || "ক",
      currentRoll: toBengaliDigits(s.currentRoll ?? ""),
      academicYear: toBengaliDigits(s.academicYear || new Date().getFullYear()),
      admissionYear: toBengaliDigits(s.admissionYear || ""),
    });
    setExtra((prev) => ({
      ...prev,
      studiedUpTo: classLabel(s.currentClass) || prev.studiedUpTo,
    }));
    setQuery("");
  };

  // আইডির ঘরে সরাসরি আইডি লিখলেও লিঙ্গসহ তথ্য বসে যাবে
  const lastFilledIdRef = useRef("");
  useEffect(() => {
    const cid = canonicalStudentId(form.studentId);
    if (!cid || cid === lastFilledIdRef.current) return;
    const found = students.find(
      (s) => canonicalStudentId(s.studentId) === cid
    );
    if (found) {
      lastFilledIdRef.current = cid;
      selectStudent(found);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.studentId, students]);

  if (isPending) {
    return <PageLoader title="লোড হচ্ছে…" />;
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="mb-3 text-2xl font-bold text-slate-900 dark:text-white">
          {title}
        </h1>
        <p className="mb-6 text-slate-600 dark:text-slate-300">
          এই পেজটি শুধু লগইন করা ব্যবহারকারীদের জন্য। {title} তৈরি করতে আগে
          লগইন করুন।
        </p>
        <Link
          href="/login"
          className="inline-block rounded-xl bg-green-600 px-6 py-3 font-bold text-white hover:bg-green-700"
        >
          লগইন করুন
        </Link>
      </div>
    );
  }

  const isGirl = ["মেয়ে", "মেয়ে", "ছাত্রী"].includes(form.gender);
  const studentWord = isGirl ? "ছাত্রী" : "ছাত্র";
  const name = form.name || "………………";
  const father = form.fatherName || "………………";
  const mother = form.motherName || "………………";
  const cls = form.currentClass;
  const section = form.currentSection;
  const roll = toBengaliDigits(normalizeDigits(form.currentRoll) || form.currentRoll);
  const sid = form.studentId
    ? formatStudentId(form.studentId)
    : "………………";
  const year = toBengaliDigits(normalizeDigits(form.academicYear) || form.academicYear);
  const admissionYear = form.admissionYear
    ? toBengaliDigits(normalizeDigits(form.admissionYear) || form.admissionYear)
    : "";

  let body = null;
  if (type === "testimonial") {
    body = (
      <>
        <p>
          এই মর্মে প্রশংসাপত্র প্রদান করা যাচ্ছে যে, <b>{name}</b>, পিতা:{" "}
          <b>{father}</b>, মাতা: <b>{mother}</b>, অত্র বিদ্যালয়ের {classDisplayLabel(cls)}র
          (শাখা: {section}, রোল: {roll}, আইডি: {sid}) একজন নিয়মিত{" "}
          {studentWord}।
        </p>
        <p>
          বিদ্যালয়ে অধ্যয়নকালে তার আচরণ ছিল {extra.conduct}। সে নিয়মিত
          বিদ্যালয়ে উপস্থিত থাকত এবং শিক্ষক-শিক্ষিকাদের প্রতি শ্রদ্ধাশীল ও
          সহপাঠীদের প্রতি বন্ধুসুলভ ছিল।
          {extra.remarks ? ` ${extra.remarks}` : ""}
        </p>
        <p>
          আমি তার উজ্জ্বল ভবিষ্যৎ ও সার্বিক সাফল্য কামনা করি।
        </p>
      </>
    );
  } else if (type === "certificate") {
    body = (
      <>
        <p>
          এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, <b>{name}</b>, পিতা: <b>{father}</b>,
          মাতা: <b>{mother}</b>, অত্র বিদ্যালয়ে {year} শিক্ষাবর্ষে{" "}
          {classDisplayLabel(cls)}তে (শাখা: {section}, রোল: {roll}, আইডি:{" "}
          {sid}) অধ্যয়নরত
          একজন নিয়মিত {studentWord}।
        </p>
        {extra.purpose ? <p>{extra.purpose}</p> : null}
        {extra.remarks ? <p>{extra.remarks}</p> : null}
        <p>তাকে এই প্রত্যয়নপত্র প্রদান করা হলো।</p>
      </>
    );
  } else {
    body = (
      <>
        <p>
          এই মর্মে ছাড়পত্র প্রদান করা যাচ্ছে যে, <b>{name}</b>, পিতা:{" "}
          <b>{father}</b>, মাতা: <b>{mother}</b>, অত্র বিদ্যালয়ে
          {admissionYear ? ` ${admissionYear} শিক্ষাবর্ষ থেকে` : ""}{" "}
          {extra.leavingDate} তারিখ পর্যন্ত অধ্যয়ন করেছে। ছাড়ার সময় সে{" "}
          {classDisplayLabel(extra.studiedUpTo || cls)}তে (শাখা: {section},
          রোল: {roll},
          আইডি: {sid}) অধ্যয়নরত ছিল।
        </p>
        <p>
          {extra.leavingReason} তাকে ছাড়পত্র প্রদান করা হলো। বিদ্যালয়ের পাওনা
          সংক্রান্ত কোনো দেনা তার নিকট অবশিষ্ট নেই। তার আচরণ ছিল{" "}
          {extra.conduct}।
          {extra.remarks ? ` ${extra.remarks}` : ""}
        </p>
        <p>
          অন্য যেকোনো বিদ্যালয়ে তার ভর্তির ক্ষেত্রে অত্র বিদ্যালয়ের কোনো আপত্তি
          নেই। আমি তার উজ্জ্বল ভবিষ্যৎ কামনা করি।
        </p>
      </>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .certificate-print,
          .certificate-print * {
            visibility: visible;
          }
          .certificate-print {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            box-shadow: none !important;
            border: none !important;
          }
          @page {
            size: A4;
            margin: 15mm;
          }
        }
      `}</style>

      <h1 className="mb-2 text-3xl font-extrabold text-slate-900 dark:text-white">
        {title}
      </h1>
      <p className="mb-6 text-slate-600 dark:text-slate-300">
        আইডি বা নাম দিয়ে শিক্ষার্থী খুঁজুন, তথ্য যাচাই করে প্রিন্ট করুন।
        শিক্ষার্থী না পাওয়া গেলে হাতে লিখেও তথ্য বসানো যাবে।
      </p>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* ফর্ম */}
        <div className="space-y-5 print:hidden">
          <div className="relative">
            <label className={labelCls}>শিক্ষার্থী খুঁজুন (আইডি / নাম)</label>
            <input
              className={inputCls}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="যেমন: ২০২২০০০১ বা ২২১ বা নামের অংশ"
            />
            {loading && (
              <p className="mt-1 flex items-center gap-2 text-xs text-slate-500"><Spinner className="h-3.5 w-3.5" /> তালিকা আনা হচ্ছে…</p>
            )}
            {loadError && (
              <p className="mt-1 text-xs text-red-600">{loadError}</p>
            )}
            {results.length > 0 && (
              <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-600 dark:bg-slate-800">
                {results.map((s) => (
                  <button
                    key={s.studentId}
                    onClick={() => selectStudent(s)}
                    className="block w-full px-4 py-2.5 text-left text-sm text-slate-800 hover:bg-green-50 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    <b>{s.name}</b> — {classDisplayLabel(s.currentClass)}, শাখা{" "}
                    {s.currentSection}, রোল {toBengaliDigits(s.currentRoll)} (
                    {formatStudentId(s.studentId)})
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>নাম <span className="text-red-500">*</span></label>
              <input className={inputCls} value={form.name} onChange={set("name")} />
            </div>
            <div>
              <label className={labelCls}>আইডি</label>
              <input
                className={inputCls}
                value={form.studentId}
                onChange={set("studentId")}
                placeholder="যেমন: ২০২৬০০০১"
              />
              {isStudentIdTooLong(form.studentId) && (
                <p role="alert" className="mt-1 text-sm font-semibold text-red-600">
                  {STUDENT_ID_TOO_LONG_MESSAGE}
                </p>
              )}
            </div>
            <div>
              <label className={labelCls}>পিতার নাম</label>
              <input className={inputCls} value={form.fatherName} onChange={set("fatherName")} />
            </div>
            <div>
              <label className={labelCls}>মাতার নাম</label>
              <input className={inputCls} value={form.motherName} onChange={set("motherName")} />
            </div>
            <div>
              <label className={labelCls}>লিঙ্গ</label>
              <select className={inputCls} value={form.gender} onChange={set("gender")}>
                <option value="ছেলে">ছাত্র</option>
                <option value="মেয়ে">ছাত্রী</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>শ্রেণি <span className="text-red-500">*</span></label>
              <select className={inputCls} value={form.currentClass} onChange={set("currentClass")}>
                {CLASS_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>শাখা <span className="text-red-500">*</span></label>
              <select className={inputCls} value={form.currentSection} onChange={set("currentSection")}>
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>রোল <span className="text-red-500">*</span></label>
              <input className={inputCls} inputMode="numeric" value={form.currentRoll} onChange={set("currentRoll")} />
            </div>
            <div>
              <label className={labelCls}>শিক্ষাবর্ষ <span className="text-red-500">*</span></label>
              <input className={inputCls} inputMode="numeric" value={form.academicYear} onChange={set("academicYear")} />
            </div>
            {type === "transfer" && (
              <div>
                <label className={labelCls}>ভর্তির বছর</label>
                <input className={inputCls} inputMode="numeric" value={form.admissionYear} onChange={set("admissionYear")} />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>সূত্র</label>
              <input className={inputCls} value={extra.refNo} onChange={setEx("refNo")} />
            </div>
            <div>
              <label className={labelCls}>তারিখ</label>
              <input className={inputCls} value={extra.date} onChange={setEx("date")} />
            </div>
            {type !== "certificate" && (
              <div>
                <label className={labelCls}>আচরণ</label>
                <input className={inputCls} value={extra.conduct} onChange={setEx("conduct")} />
              </div>
            )}
            {type === "transfer" && (
              <>
                <div>
                  <label className={labelCls}>ছাড়ার তারিখ</label>
                  <input className={inputCls} value={extra.leavingDate} onChange={setEx("leavingDate")} />
                </div>
                <div>
                  <label className={labelCls}>কোন শ্রেণি পর্যন্ত পড়েছে</label>
                  <select className={inputCls} value={extra.studiedUpTo || form.currentClass} onChange={setEx("studiedUpTo")}>
                    {CLASS_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>ছাড়ার কারণ</label>
                  <input className={inputCls} value={extra.leavingReason} onChange={setEx("leavingReason")} />
                </div>
              </>
            )}
            {type === "certificate" && (
              <div className="sm:col-span-2">
                <label className={labelCls}>উদ্দেশ্য / অতিরিক্ত বক্তব্য</label>
                <textarea className={inputCls} rows={2} value={extra.purpose} onChange={setEx("purpose")} placeholder="যেমন: উপবৃত্তির আবেদনের জন্য এই প্রত্যয়নপত্র প্রদান করা হলো।" />
              </div>
            )}
            <div className="sm:col-span-2">
              <label className={labelCls}>মন্তব্য (ঐচ্ছিক)</label>
              <textarea className={inputCls} rows={2} value={extra.remarks} onChange={setEx("remarks")} />
            </div>
          </div>

          <button
            onClick={() => { toastInfo("প্রিন্টের জন্য তৈরি হচ্ছে…"); window.print(); }}
            className="w-full rounded-xl bg-green-600 px-6 py-3 font-bold text-white hover:bg-green-700 sm:w-auto"
          >
            🖨️ প্রিন্ট করুন
          </button>
        </div>

        {/* প্রিভিউ */}
        <div>
          <div className="certificate-print relative overflow-hidden rounded-2xl border-2 border-green-800 bg-white p-8 text-slate-900 shadow-lg">
            <DpeWatermark />
            <div className="relative z-10">
            <div className="text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="https://rasheduzzaman1978.github.io/my-school-project/school_image/school-logo.png" alt="বিদ্যালয়ের লোগো" className="mx-auto mb-2 h-16 w-16 rounded-full object-cover" />
              <h2 className="text-2xl font-extrabold text-green-900">
                গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়
              </h2>
              <p className="mt-1 text-sm">
                গ্রামঃ পারকুল, ডাকঘরঃ গয়হাট্টা-৬৭৬২, ইউনিয়নঃ পূর্ণিমাগাতী,
                উপজেলাঃ উল্লাপাড়া, জেলাঃ সিরাজগঞ্জ
              </p>
              <p className="text-xs text-slate-600">
                EMIS Code: {toBengaliDigits("91115010701")} | বিদ্যালয় কোড:{" "}
                {toBengaliDigits("117853")} | মোবাইল: {toBengaliDigits("01716-651946")} |
                ই-মেইল: ggps1929@gmail.com
              </p>
            </div>

            <div className="my-5 border-y-2 border-green-800 py-1" />

            <div className="mb-4 flex items-start justify-between text-sm">
              <span>সূত্র: {extra.refNo}</span>
              <span>তারিখ: {extra.date}</span>
            </div>

            <div className="mb-6 text-center">
              <span className="inline-block rounded-full border-2 border-green-800 px-8 py-1.5 text-xl font-extrabold tracking-wide text-green-900">
                {title}
              </span>
            </div>

            <div className="space-y-4 text-justify text-[17px] leading-8">
              {body}
            </div>

            <div className="mt-14 flex items-end justify-between">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-dashed border-slate-400 text-center text-xs text-slate-500">
                সিল
              </div>
              <div className="text-center">
                <div className="mb-1 h-10 w-56 border-b border-slate-400" />
                <p className="font-bold">মোঃ রাশেদুজ্জামান</p>
                <p className="text-sm">প্রধান শিক্ষক (ভারপ্রাপ্ত)</p>
                <p className="text-sm">গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়</p>
              </div>
            </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
