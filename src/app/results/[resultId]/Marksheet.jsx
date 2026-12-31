"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import {
  canonicalStudentId,
  formatStudentId,
  normalizeStudentId,
} from "@/lib/studentId";
import { classDisplayLabel } from "@/lib/classes";
import DpeWatermark from "@/components/DpeWatermark";
import { toastSuccess, toastError } from "@/lib/toast";
import { ButtonSpinner } from "@/components/Loader";
import { authClient } from "@/lib/auth-client";

const EXAM_ORDER = [
  "১ম প্রান্তিক মূল্যায়ন",
  "২য় প্রান্তিক মূল্যায়ন",
  "চূড়ান্ত মূল্যায়ন",
];

const SUBJECT_LABELS = {
  environment: "পরিবেশ পরিচিতি",
  bangla: "বাংলা",
  english: "ইংরেজি",
  math: "গণিত",
  science: "বিজ্ঞান",
  bawobi: "বাংলাদেশ ও বিশ্বপরিচয়",
  religion: "ধর্ম",
  others: "অন্যান্য",
};

const LOWER_ORDER = [
  "bangla",
  "english",
  "math",
  "environment",
  "religion",
  "others",
];
const UPPER_ORDER = [
  "bangla",
  "english",
  "math",
  "science",
  "bawobi",
  "religion",
  "others",
];

const toBn = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  return String(value).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
};

export default function Marksheet({ current, allResults }) {
  const [view, setView] = useState("single"); // single | two | combined
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const printRef = useRef(null);

  // শিক্ষার্থীর ছবি: শুধু লগইন অবস্থায়। সেশন-গেটেড প্রক্সি দিয়ে আসে
  // (/api/student-info/[id] সেশন না থাকলে 401 দেয় এবং সার্ভার থেকে
  // x-admin-key যোগ হয়); পাবলিক API-তে ছবি কখনো যায় না।
  const { data: session } = authClient.useSession();
  const [studentPhoto, setStudentPhoto] = useState(null);
  const isLoggedIn = Boolean(session?.user);

  useEffect(() => {
    if (!isLoggedIn) {
      setStudentPhoto(null);
      return;
    }
    const studentId = canonicalStudentId(current.studentId);
    if (!studentId) return;
    let cancelled = false;
    fetch(`/api/student-info/${encodeURIComponent(studentId)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const record = data?.student || data?.data || data;
        setStudentPhoto(
          typeof record?.photo === "string" && record.photo
            ? record.photo
            : null
        );
      })
      .catch(() => {
        if (!cancelled) setStudentPhoto(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, current.studentId]);

  const studentResults = useMemo(
    () =>
      allResults.filter(
        (r) =>
          canonicalStudentId(r.studentId) ===
            canonicalStudentId(current.studentId) &&
          String(r.academicYear) === String(current.academicYear)
      ),
    [allResults, current]
  );

  const byExam = useMemo(() => {
    const map = {};
    for (const exam of EXAM_ORDER) {
      map[exam] = studentResults.find((r) => r.examName === exam) || null;
    }
    return map;
  }, [studentResults]);

  const isUpper = ["তৃতীয়", "চতুর্থ", "পঞ্চম"].includes(current.className);
  const subjectOrder = isUpper ? UPPER_ORDER : LOWER_ORDER;

  // সম্মিলিত মেধাক্রম: একই শ্রেণি, শাখা ও শিক্ষাবর্ষে যাদের
  // নির্দিষ্ট পরীক্ষাগুলোর সব ফলাফল আছে, তাদের সর্বমোটের ভিত্তিতে
  const computeCombined = (exams) => {
    const group = allResults.filter(
      (r) =>
        r.className === current.className &&
        r.section === current.section &&
        String(r.academicYear) === String(current.academicYear) &&
        exams.includes(r.examName)
    );
    const totalsByStudent = new Map();
    for (const r of group) {
      const key = canonicalStudentId(r.studentId);
      if (!totalsByStudent.has(key)) {
        totalsByStudent.set(key, { exams: new Set(), sum: 0 });
      }
      const entry = totalsByStudent.get(key);
      if (!entry.exams.has(r.examName)) {
        entry.exams.add(r.examName);
        entry.sum += Number(r.total) || 0;
      }
    }
    const complete = [...totalsByStudent.entries()]
      .filter(([, v]) => v.exams.size === exams.length)
      .map(([studentId, v]) => ({ studentId, sum: v.sum }))
      .sort((a, b) => b.sum - a.sum);
    const mine = complete.find(
      (st) => st.studentId === canonicalStudentId(current.studentId)
    );
    if (!mine) return { total: null, position: null, count: complete.length };
    const position = complete.findIndex((st) => st.sum === mine.sum) + 1;
    return { total: mine.sum, position, count: complete.length };
  };

  const viewExams =
    view === "two" ? EXAM_ORDER.slice(0, 2) : EXAM_ORDER;
  const combined = useMemo(
    () => computeCombined(viewExams),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allResults, current, view]
  );

  const handleDownloadPdf = async () => {
    if (downloadingPdf || !printRef.current) return;
    setDownloadingPdf(true);
    let clone = null;
    try {
      const html2pdf = (await import("html2pdf.js")).default;
      clone = printRef.current.cloneNode(true);
      clone.style.position = "absolute";
      clone.style.left = "-9999px";
      clone.style.top = "0";
      clone.style.width = "794px";
      clone.style.background = "#ffffff";
      clone.style.color = "#000000";
      clone.style.overflow = "visible";
      document.body.appendChild(clone);
      const worker = html2pdf()
        .set({
          margin: 0,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        })
        .from(clone);
      const canvas = await worker.toCanvas().get("canvas");
      const pdf = await worker.toPdf().get("pdf");
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const ratio = Math.min(pageW / canvas.width, pageH / canvas.height);
      const imgW = canvas.width * ratio;
      const imgH = canvas.height * ratio;
      pdf.addImage(
        canvas.toDataURL("image/jpeg", 0.98),
        "JPEG",
        (pageW - imgW) / 2,
        0,
        imgW,
        imgH
      );
      const viewLabel =
        view === "single"
          ? current.examName
          : view === "two"
            ? "দুই-পরীক্ষা-একত্রে"
            : "তিন-পরীক্ষা-একত্রে";
      pdf.save(
        `marksheet-${canonicalStudentId(current.studentId) || "student"}-${viewLabel}.pdf`
      );
      toastSuccess("নম্বরপত্রের PDF ডাউনলোড হয়েছে।");
    } catch {
      toastError("PDF তৈরি করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      if (clone) clone.remove();
      setDownloadingPdf(false);
    }
  };

  const roll =
    current.roll !== undefined && current.roll !== null && current.roll !== ""
      ? current.roll
      : normalizeStudentId(current.studentId)?.slice(4) || "";
  const hasAllExams = viewExams.every((exam) => byExam[exam]);

  const cell =
    "border border-slate-400 px-3 py-2 text-center dark:border-slate-600 print:border-slate-400 print:px-2 print:py-1";
  const labelCell = `${cell} bg-slate-50 font-semibold dark:bg-slate-800 print:bg-slate-50`;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 print:max-w-none print:p-0">
      {/* নিয়ন্ত্রণ বোতাম (প্রিন্টে আসবে না) */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/results"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
        >
          ← ফলাফলের তালিকা
        </Link>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setView("single")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              view === "single"
                ? "bg-green-700 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            }`}
          >
            শুধু এই পরীক্ষা
          </button>
          <button
            onClick={() => setView("two")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              view === "two"
                ? "bg-green-700 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            }`}
          >
            দুই পরীক্ষা একত্রে
          </button>
          <button
            onClick={() => setView("combined")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              view === "combined"
                ? "bg-green-700 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            }`}
          >
            তিন পরীক্ষা একত্রে
          </button>
          <button
            onClick={() => window.print()}
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            🖨️ প্রিন্ট করুন
          </button>
          <button
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {downloadingPdf ? <ButtonSpinner /> : null}
            ⬇️ ডাউনলোড করুন
          </button>
        </div>
      </div>

      {/* নম্বরপত্র */}
      <div
        id="print-area"
        ref={printRef}
        className="relative overflow-x-auto print:overflow-hidden rounded-2xl border border-slate-300 bg-white p-6 text-slate-900 shadow-sm dark:border-slate-700 dark:bg-[#04122d] dark:text-white sm:p-10 print:rounded-none print:border-0 print:bg-white print:px-[10mm] print:pb-[6mm] print:pt-[6mm] print:text-black print:shadow-none"
      >
        <DpeWatermark />
        <div className="relative z-10 min-w-[640px] print:min-w-0">
        {/* হেডার */}
        <div className="flex items-center gap-4 text-left">
          <Image
            src="https://rasheduzzaman1978.github.io/my-school-project/school_image/school-logo.png"
            width={88}
            height={88}
            alt="বিদ্যালয়ের লোগো"
            className="h-16 w-16 shrink-0 rounded-full sm:h-[88px] sm:w-[88px] print:h-[80px] print:w-[80px]"
          />
          <div>
            <h1 className="text-xl font-bold leading-tight text-green-800 dark:text-green-300 sm:text-[32px] print:text-[30px] print:text-green-800">
              গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়
            </h1>
            <p className="mt-1 text-sm sm:text-lg print:text-base">
              গ্রাম: পারকুল, ডাকঘর: গয়হাট্টা-৬৭৬২, উল্লাপাড়া, সিরাজগঞ্জ।
            </p>
            <p className="text-xs sm:text-base print:text-sm">
              স্থাপিত: ১৯২৯ খ্রিষ্টাব্দ | EMIS Code: 91115010701 | ইমেইল:
              ggps1929@gmail.com
            </p>
          </div>
          {isLoggedIn && (
            <div className="ml-auto shrink-0">
              {studentPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={studentPhoto}
                  alt={`${current.name}-এর ছবি`}
                  className="h-32 w-24 rounded-md border-2 border-green-800 object-cover [print-color-adjust:exact] print:h-[38mm] print:w-[30mm]"
                />
              ) : (
                <div className="flex h-32 w-24 items-center justify-center rounded-md border-2 border-dashed border-slate-400 text-sm text-slate-500 print:h-[38mm] print:w-[30mm] print:border-slate-400">
                  ছবি
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-3 border-t-[3px] border-green-800 print:mt-2" />

        <div className="mt-16 text-center print:mt-[28mm]">
          <span className="inline-flex items-center justify-center rounded-md border-2 border-green-700 px-8 py-1.5 text-lg print:py-1 print:text-base font-bold tracking-wide text-green-800 dark:text-green-300">
            নম্বরপত্র
          </span>
          <p className="mt-2 font-semibold text-red-600 print:mt-1.5 print:text-sm">
            {view === "single"
              ? `${current.examName} • ${toBn(current.academicYear)}`
              : `${viewExams.join(" + ")} • ${toBn(current.academicYear)}`}
          </p>
        </div>

        {/* শিক্ষার্থীর তথ্য */}
        <table className="mt-4 w-full border-collapse text-sm sm:text-base print:mt-3 print:text-sm">
          <tbody>
            <tr>
              <td className={labelCell}>নাম</td>
              <td className={cell}>{current.name}</td>
              <td className={labelCell}>শ্রেণি</td>
              <td className={cell}>{classDisplayLabel(current.className)}</td>
              <td className={labelCell}>রোল</td>
              <td className={cell}>{toBn(Number(roll) || roll)}</td>
              <td className={labelCell}>শাখা</td>
              <td className={cell}>{current.section}</td>
            </tr>
            <tr>
              <td className={labelCell}>আইডি</td>
              <td className={cell} colSpan={3}>
                {formatStudentId(current.studentId) || "—"}
              </td>
              <td className={labelCell}>শিক্ষাবর্ষ</td>
              <td className={cell}>{toBn(current.academicYear)}</td>
              <td className={labelCell}>উপস্থিতি</td>
              <td className={cell}>{current.attendance || "—"}</td>
            </tr>
            {(current.fatherName || current.motherName) && (
              <tr>
                <td className={labelCell}>পিতার নাম</td>
                <td className={`${cell} whitespace-nowrap`} colSpan={3}>
                  {current.fatherName || "—"}
                </td>
                <td className={labelCell}>মাতার নাম</td>
                <td className={`${cell} whitespace-nowrap`} colSpan={3}>
                  {current.motherName || "—"}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* নম্বর */}
        {view === "single" ? (
          <table className="mt-4 w-full border-collapse text-sm sm:text-base print:mt-3 print:text-sm">
            <thead>
              <tr>
                <th className={labelCell}>বিষয়সমূহ</th>
                <th className={labelCell}>{current.examName}</th>
              </tr>
            </thead>
            <tbody>
              {subjectOrder.map((subject) => (
                <tr key={subject}>
                  <td className={`${cell} text-left`}>
                    {SUBJECT_LABELS[subject]}
                  </td>
                  <td className={cell}>
                    {toBn(current.subjects?.[subject] ?? "—")}
                  </td>
                </tr>
              ))}
              <tr className="font-bold">
                <td className={`${cell} text-left`}>মোট</td>
                <td className={cell}>{toBn(current.total)}</td>
              </tr>
              <tr className="font-bold">
                <td className={`${cell} text-left`}>বর্তমান অবস্থান</td>
                <td className={cell}>{toBn(current.position)}</td>
              </tr>
            </tbody>
          </table>
        ) : (
          <>
            <table className="mt-4 w-full border-collapse text-sm sm:text-base print:mt-3 print:text-sm">
              <thead>
                <tr>
                  <th className={labelCell}>বিষয়সমূহ</th>
                  {viewExams.map((exam) => (
                    <th key={exam} className={labelCell}>
                      {exam}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {subjectOrder.map((subject) => (
                  <tr key={subject}>
                    <td className={`${cell} text-left`}>
                      {SUBJECT_LABELS[subject]}
                    </td>
                    {viewExams.map((exam) => (
                      <td key={exam} className={cell}>
                        {toBn(byExam[exam]?.subjects?.[subject] ?? "—")}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="font-bold">
                  <td className={`${cell} text-left`}>মোট</td>
                  {viewExams.map((exam) => (
                    <td key={exam} className={cell}>
                      {toBn(byExam[exam]?.total ?? "—")}
                    </td>
                  ))}
                </tr>
                <tr className="font-bold">
                  <td className={`${cell} text-left`}>বর্তমান অবস্থান</td>
                  {viewExams.map((exam) => (
                    <td key={exam} className={cell}>
                      {toBn(byExam[exam]?.position ?? "—")}
                    </td>
                  ))}
                </tr>
                <tr className="bg-green-50 font-bold dark:bg-green-900/30 print:bg-green-50">
                  <td className={`${cell} text-left`}>সর্বমোট</td>
                  <td className={cell} colSpan={viewExams.length}>
                    {combined.total !== null
                      ? toBn(combined.total)
                      : toBn(
                          viewExams.reduce(
                            (sum, exam) =>
                              sum + (Number(byExam[exam]?.total) || 0),
                            0
                          )
                        )}
                  </td>
                </tr>
                <tr className="bg-green-50 font-bold dark:bg-green-900/30 print:bg-green-50">
                  <td className={`${cell} text-left`}>
                    সম্মিলিত মেধাক্রম
                  </td>
                  <td className={cell} colSpan={viewExams.length}>
                    {combined.position !== null
                      ? toBn(combined.position)
                      : "—"}
                  </td>
                </tr>
              </tbody>
            </table>
            {!hasAllExams && (
              <p className="mt-3 text-center text-sm text-amber-600 print:hidden">
                এই শিক্ষার্থীর {view === "two" ? "দুই" : "তিন"} পরীক্ষার সব
                ফলাফল এখনো যোগ হয়নি, তাই সম্মিলিত মেধাক্রম দেখানো যাচ্ছে না।
              </p>
            )}
          </>
        )}

        {/* স্বাক্ষর */}
        <div className="mt-40 grid grid-cols-3 gap-6 text-center text-xs [break-inside:avoid] sm:text-sm print:mt-[60mm] print:text-xs">
          <div>
            <div className="mx-auto mb-2 w-full max-w-[160px] border-t border-slate-700 dark:border-slate-300 print:border-slate-700" />
            <p>অভিভাবকের স্বাক্ষর</p>
          </div>
          <div>
            <div className="mx-auto mb-2 w-full max-w-[160px] border-t border-slate-700 dark:border-slate-300 print:border-slate-700" />
            <p>শ্রেণি শিক্ষকের স্বাক্ষর</p>
          </div>
          <div>
            <div className="mx-auto mb-2 w-full max-w-[160px] border-t border-slate-700 dark:border-slate-300 print:border-slate-700" />
            <p className="font-bold">মোঃ রাশেদুজ্জামান</p>
            <p>প্রধান শিক্ষক (ভারপ্রাপ্ত)</p>
            <p>গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়</p>
          </div>
        </div>
        </div>
      </div>

      <style>{`
        @page { size: A4 portrait; margin: 0; }
        @media print {
          body * { visibility: hidden; }
          #print-area, #print-area * { visibility: visible; }
          #print-area {
            position: absolute;
            left: 0; top: 0;
            width: 100%;
            background: white !important;
            color: black !important;
          }
        }
      `}</style>
    </div>
  );
}
