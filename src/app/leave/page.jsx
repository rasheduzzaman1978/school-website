"use client";

// ছুটির দরখাস্ত: শিক্ষক, প্রধান শিক্ষক ও শিক্ষার্থী — ফরম, নমুনা অনুযায়ী
// প্রিভিউ, প্রিন্ট/PDF, জমা; বিকল্প শিক্ষকের সম্মতি ও স্বাক্ষর; Admin-এর
// অনুমোদন/বাতিল/মুছে ফেলা। বছরে নৈমিত্তিক ছুটি ২০ দিন।

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import DateInput from "@/components/DateInput";
import LeaveApplicationLetter from "@/components/LeaveApplicationLetter";
import PaginationControls, { paginate } from "@/components/PaginationControls";
import { downloadElementAsPdf } from "@/lib/downloadPdf";
import { toBengaliDigits } from "@/lib/studentId";
import { mobileMatchesQuery } from "@/lib/mobile";
import {
  CASUAL_LEAVE_TOTAL,
  LEAVE_STAFF_ROLES,
  LEAVE_STATUS_LABELS,
  LEAVE_TYPE_LABELS,
  formatTimestampBn,
  leaveDays,
  leaveTypeForRole,
  normalizeLeaveApplication,
  todayIsoDhaka,
} from "@/lib/leave";

const STATUS_STYLES = {
  pending_consent: "bg-amber-100 text-amber-800 ring-amber-300",
  consent_given: "bg-teal-100 text-teal-800 ring-teal-300",
  pending_approval: "bg-sky-100 text-sky-800 ring-sky-300",
  submitted: "bg-violet-100 text-violet-800 ring-violet-300",
  approved: "bg-emerald-100 text-emerald-800 ring-emerald-300",
  rejected: "bg-red-100 text-red-800 ring-red-300",
};

const inputCls =
  "w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200";

// ছুটির সাধারণ কারণ — ড্রপডাউন থেকে বেছে নেওয়া যায়, আবার নিচের ঘরে
// নিজের মতো করে লিখে বদলেও দেওয়া যায়। দরখাস্তে “… কারণে” আকারে বসে।
const LEAVE_REASONS = [
  "অসুস্থতার",
  "পারিবারিক কাজের",
  "জরুরি ব্যক্তিগত কাজের",
  "চিকিৎসার",
  "আত্মীয়ের অসুস্থতার",
  "আত্মীয়ের মৃত্যুর",
  "ধর্মীয়/সামাজিক অনুষ্ঠানের",
  "সরকারি কাজ/প্রশিক্ষণের",
];
const OTHER_REASON = "অন্যান্য";

// বাতিলের সাধারণ কারণ — ড্রপডাউন থেকে বেছে নেওয়া যায়, লিখেও দেওয়া যায়
const REJECTION_REASONS = [
  "বিদ্যালয়ের কাজের প্রয়োজনে",
  "পরীক্ষা/জরুরি কাজ থাকায়",
  "বিকল্প ব্যবস্থা না থাকায়",
  "ছুটির সীমা অতিক্রম করায়",
  "তারিখ/তথ্য সঠিক না থাকায়",
];

export default function LeavePage() {
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [me, setMe] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [tab, setTab] = useState("new");
  const [selected, setSelected] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [appSearch, setAppSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState("10");
  const [consentPage, setConsentPage] = useState(1);
  const [consentPageSize, setConsentPageSize] = useState("10");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const letterRef = useRef(null);
  const previewRef = useRef(null);
  const cardLetterRef = useRef(null);
  // কার্ড থেকে সরাসরি প্রিন্ট/PDF: কোন দরখাস্তের চিঠি ছাপা হবে
  const [cardPrint, setCardPrint] = useState(null);

  const [form, setForm] = useState({
    reason: "",
    fromDate: "",
    toDate: "",
    substituteId: "",
    guardianName: "",
  });

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/leave-applications", { cache: "no-store" });
      if (!res.ok) {
        setRole(null);
        return;
      }
      const data = await res.json();
      setRole(data.role);
      setMe(data.me);
      setTeachers(data.teachers || []);
      setApplications((data.applications || []).map(normalizeLeaveApplication));
    } catch {
      toast.error("তথ্য আনা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const days = leaveDays(form.fromDate, form.toDate);
  // সব কর্মচারীর (প্রধান শিক্ষক/সহকারী শিক্ষক/অফিস সহকারী/দপ্তরী/
  // পিয়ন/অন্যান্য) বিকল্প/পরিচালনাকারী শিক্ষকের সম্মতি বাধ্যতামূলক।
  const isStaff =
    role === "teacher" || role === "admin" || LEAVE_STAFF_ROLES.includes(role);
  const substitute = teachers.find((t) => t.id === form.substituteId);

  const previewApp = useMemo(() => {
    if (!role) return null;
    const base = {
      reason: form.reason.trim() || "………………",
      fromDate: form.fromDate,
      toDate: form.toDate,
      days: days || 0,
      applicationDate: todayIsoDhaka(),
      substituteName: substitute?.name || "",
      substituteSignature: null,
      usedDaysBefore: me?.usedDays ?? 0,
    };
    if (role === "student") {
      const s = me?.student || {};
      return {
        ...base,
        type: "student",
        applicantName: s.name || "",
        student: s,
        guardianName: form.guardianName.trim(),
        applicantSignature: null,
      };
    }
    return {
      ...base,
      type: leaveTypeForRole(role),
      applicantName: me?.name || "",
      applicantSignature: me?.signature || null,
    };
  }, [role, form, days, substitute, me]);

  const exceeds =
    isStaff && days && (me?.usedDays ?? 0) + days > CASUAL_LEAVE_TOTAL;

  const submit = async () => {
    if (!form.reason.trim())
      return toast.error("ছুটির কারণ বেছে নিন অথবা লিখুন।");
    if (!days)
      return toast.error("সঠিক তারিখ দিন (শেষ তারিখ শুরুর আগে হতে পারবে না)।");
    if (isStaff && !form.substituteId)
      return toast.error(
        role === "admin"
          ? "ছুটিকালীন বিদ্যালয় পরিচালনাকারী শিক্ষক বেছে নিন।"
          : "বিকল্প শিক্ষক বেছে নিন।"
      );
    setSubmitting(true);
    try {
      const res = await fetch("/api/leave-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "জমা দেওয়া যায়নি।");
      toast.success(
        role === "student"
          ? "দরখাস্ত জমা হয়েছে, প্রধান শিক্ষকের কাছে পাঠানো হয়েছে। অনুমোদনের পর প্রিন্ট/PDF করা যাবে।"
          : "সম্মতির অনুরোধ পাঠানো হয়েছে। বিকল্প শিক্ষক সম্মতি দিলে “আমার দরখাস্ত” থেকে জমা দিন চাপলেই Admin-এর কাছে যাবে।"
      );
      setForm({ reason: "", fromDate: "", toDate: "", substituteId: "", guardianName: "" });
      await load();
      setSelected(normalizeLeaveApplication(data.application));
      setTab("list");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const act = async (app, action, extra = {}) => {
    if (action === "delete" && !window.confirm("এই দরখাস্তটি মুছে ফেলবেন?"))
      return;
    setBusyId(app._id);
    try {
      const res = await fetch(`/api/leave-applications/${app._id}`, {
        method: action === "delete" ? "DELETE" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body:
          action === "delete"
            ? undefined
            : JSON.stringify({ action, ...extra }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "কাজটি করা যায়নি।");
      toast.success(data.message);
      if (action === "reject") {
        setRejectTarget(null);
        setRejectReason("");
      }
      if (action === "delete") setSelected(null);
      else if (selected?._id === app._id) setSelected(normalizeLeaveApplication(data.application));
      await load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  // প্রিন্ট/PDF শুধু অনুমোদনের পর — সব ধরনের দরখাস্তে
  // (প্রধান শিক্ষক/শিক্ষক/কর্মচারী/শিক্ষার্থী)। তার আগে বাটন বন্ধ।
  const PRINT_BLOCKED_MSG =
    "অনুমোদনের আগে প্রিন্ট/PDF করা যাবে না। দরখাস্ত অনুমোদিত হলে প্রিন্ট ও PDF ডাউনলোড চালু হবে।";
  const printLetter = (app) => {
    if (app?.status !== "approved") return toast.error(PRINT_BLOCKED_MSG);
    window.print();
  };
  const downloadPdf = async (ref, name, app) => {
    if (app?.status !== "approved") return toast.error(PRINT_BLOCKED_MSG);
    if (!ref.current) return;
    // PDF-তেও প্রিন্টের মতো বামে ১.৫ ইঞ্চি মার্জিন রাখতে capture class
    ref.current.classList.add("leave-pdf-capture");
    try {
      await downloadElementAsPdf(ref.current, {
        filename: `ছুটির-দরখাস্ত-${name || ""}.pdf`,
      });
    } catch {
      toast.error("PDF তৈরি করা যায়নি। প্রিন্ট করে PDF সংরক্ষণ করুন।");
    } finally {
      ref.current?.classList.remove("leave-pdf-capture");
    }
  };

  // কার্ডের প্রিন্ট/PDF বাটন: লুকানো চিঠিটি রেন্ডার হওয়ার পর
  // বিস্তারিত পেজের একই print/PDF পথেই ছাপা/ডাউনলোড হয়।
  useEffect(() => {
    if (!cardPrint) return;
    let cancelled = false;
    (async () => {
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r))
      );
      if (cancelled) return;
      if (cardPrint.action === "pdf") {
        await downloadPdf(
          cardLetterRef,
          cardPrint.app.applicantName,
          cardPrint.app
        );
        if (!cancelled) setCardPrint(null);
      } else {
        printLetter(cardPrint.app);
        // প্রিন্ট শেষ হলে (afterprint) লুকানো চিঠি সরিয়ে দেওয়া হয়
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardPrint]);

  useEffect(() => {
    const clear = () =>
      setCardPrint((prev) => (prev?.action === "print" ? null : prev));
    window.addEventListener("afterprint", clear);
    return () => window.removeEventListener("afterprint", clear);
  }, []);

  const myId = me?.id;
  const myIds = me?.ids?.length ? me.ids : myId ? [myId] : [];
  const consentPending = applications.filter(
    (a) =>
      a.status === "pending_consent" && myIds.includes(String(a.substituteId))
  );
  const visibleApps = applications.filter((a) => {
    if (statusFilter !== "all" && a.status !== statusFilter) return false;
    if (typeFilter !== "all" && a.type !== typeFilter) return false;
    const q = appSearch.trim();
    if (!q) return true;
    return (
      String(a.applicantName || "").includes(q) ||
      mobileMatchesQuery(a.applicantMobile, q)
    );
  });

  if (loading)
    return (
      <main className="mx-auto max-w-5xl px-4 py-16 text-center text-gray-600">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-700" />
        ছুটির দরখাস্ত লোড হচ্ছে…
      </main>
    );

  if (!role)
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-3xl bg-white p-8 shadow ring-1 ring-emerald-100">
          <p className="text-5xl">📝</p>
          <h1 className="mt-4 text-2xl font-extrabold text-emerald-900">
            ছুটির দরখাস্ত
          </h1>
          <p className="mt-2 text-gray-600">এটা দেখতে লগইন করতে হবে</p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-xl bg-emerald-700 px-6 py-3 font-bold text-white hover:bg-emerald-800"
          >
            লগইন করুন
          </Link>
        </div>
      </main>
    );

  const tabs = [
    { id: "new", label: "✍️ নতুন দরখাস্ত" },
    {
      id: "list",
      label: role === "admin" ? "📋 সব দরখাস্ত" : "📋 আমার দরখাস্ত",
    },
  ];
  if (consentPending.length)
    tabs.push({
      id: "consent",
      label: `✒️ সম্মতির অপেক্ষায় (${toBengaliDigits(consentPending.length)})`,
    });

  const renderAppCard = (app) => (
    <div
      key={app._id}
      className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-emerald-100"
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-extrabold text-emerald-950">{app.applicantName}</p>
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
          {LEAVE_TYPE_LABELS[app.type] || "অন্যান্য"}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${STATUS_STYLES[app.status] || ""}`}
        >
          {LEAVE_STATUS_LABELS[app.status] || app.status}
        </span>
      </div>
      <p className="mt-2 text-gray-700">
        কারণ: {app.reason} · {toBengaliDigits(app.days)} দিন (
        {toBengaliDigits(app.fromDate.split("-").reverse().join("-"))} থেকে{" "}
        {toBengaliDigits(app.toDate.split("-").reverse().join("-"))})
      </p>
      {app.substituteName && (
        <p className="text-gray-600">
          {app.type === "head" ? "পরিচালনাকারী" : "বিকল্প শিক্ষক"}:{" "}
          {app.substituteName}
          {app.consentAt
            ? ` · সম্মতি: ${formatTimestampBn(app.consentAt)}`
            : " · সম্মতি বাকি"}
        </p>
      )}
      {app.status === "rejected" && app.rejectionReason && (
        <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 font-semibold text-red-800 ring-1 ring-red-200">
          বাতিলের কারণ: {app.rejectionReason}
        </p>
      )}
      <p className="mt-1 text-sm text-gray-500">
        জমা: {formatTimestampBn(app.createdAt)}
        {app.submittedAt &&
          ` · চূড়ান্ত জমা: ${formatTimestampBn(app.submittedAt)}`}
        {app.decidedAt &&
          ` · সিদ্ধান্ত: ${formatTimestampBn(app.decidedAt)}`}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelected(app)}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
        >
          দরখাস্ত দেখুন
        </button>
        <button
          type="button"
          disabled={app.status !== "approved" || Boolean(cardPrint)}
          title={app.status !== "approved" ? PRINT_BLOCKED_MSG : undefined}
          onClick={() => setCardPrint({ app, action: "print" })}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          🖨️ প্রিন্ট করুন
        </button>
        <button
          type="button"
          disabled={app.status !== "approved" || Boolean(cardPrint)}
          title={app.status !== "approved" ? PRINT_BLOCKED_MSG : undefined}
          onClick={() => setCardPrint({ app, action: "pdf" })}
          className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-white hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          ⬇️ PDF ডাউনলোড
        </button>
        {app.status === "consent_given" &&
          (app.applicantId === myId || myIds.includes(String(app.applicantId))) && (
            <button
              type="button"
              disabled={busyId === app._id}
              onClick={() => act(app, "final_submit")}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              ✅ সম্মতি পাওয়া গেছে — জমা দিন
            </button>
          )}
        {app.status === "pending_consent" &&
          (app.applicantId === myId || myIds.includes(String(app.applicantId))) && (
            <span className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 ring-1 ring-amber-200">
              সম্মতি ছাড়া জমা/প্রিন্ট করা যাবে না
            </span>
          )}
        {app.status === "pending_consent" &&
          myIds.includes(String(app.substituteId)) && (
          <button
            type="button"
            disabled={busyId === app._id}
            onClick={() => act(app, "consent")}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-60"
          >
            অবগত হলাম — সম্মতি ও স্বাক্ষর দিন
          </button>
        )}
        {role === "admin" &&
          ["pending_approval", "pending_consent", "submitted"].includes(
            app.status
          ) && (
            <>
              <button
                type="button"
                disabled={busyId === app._id || app.status === "pending_consent"}
                title={
                  app.status === "pending_consent"
                    ? "বিকল্প/পরিচালনাকারী শিক্ষকের সম্মতির অপেক্ষায় আছে। সম্মতি পাওয়ার পর অনুমোদন করা যাবে।"
                    : undefined
                }
                onClick={() => act(app, "approve")}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                অনুমোদন
              </button>
              <button
                type="button"
                disabled={busyId === app._id}
                onClick={() => {
                  setRejectTarget(app);
                  setRejectReason("");
                }}
                className="rounded-lg bg-red-500 px-4 py-2 text-sm font-bold text-white hover:bg-red-600 disabled:opacity-60"
              >
                বাতিল
              </button>
            </>
          )}
        {(role === "admin" ||
          app.applicantId === myId ||
          app.applicantId === `student:${me?.student?.studentId}`) && (
          <button
            type="button"
            disabled={busyId === app._id}
            onClick={() => act(app, "delete")}
            className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-red-600 ring-1 ring-red-300 hover:bg-red-50 disabled:opacity-60"
          >
            মুছে ফেলুন
          </button>
        )}
      </div>
    </div>
  );

  return (
    <main className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-4">
      <style>{`
        .leave-letter { padding: 2rem 1.25rem; }
        @media (min-width: 640px) {
          .leave-letter { padding: 0.7in 0.6in 0.6in 1.5in; }
        }
        .leave-pdf-capture .leave-letter {
          padding: 0.7in 0.6in 0.6in 1.5in !important;
        }
        @media print {
          @page { size: A4 portrait; margin: 0; }
          body * { visibility: hidden !important; }
          .leave-print-area, .leave-print-area * { visibility: visible !important; }
          .leave-print-area {
            position: absolute !important; inset: 0 auto auto 0 !important;
            width: 210mm !important; max-width: 210mm !important;
            margin: 0 !important; padding: 0 !important;
            box-shadow: none !important; border-radius: 0 !important;
            background: #fff !important;
          }
          .leave-letter {
            width: 210mm !important; max-width: 210mm !important;
            /* বাম মার্জিন কমপক্ষে ১.৫ ইঞ্চি */
            padding: 0.7in 0.6in 0.6in 1.5in !important;
            box-shadow: none !important;
          }
        }
      `}</style>

      <div className="print:hidden">
        <h1 className="text-3xl font-extrabold text-emerald-950">
          📝 ছুটির দরখাস্ত
        </h1>
        <p className="mt-1 text-gray-600">
          {role === "admin"
            ? "আপনার দরখাস্ত উপজেলা সহকারী প্রাথমিক শিক্ষা অফিসার বরাবর যাবে; শিক্ষক, কর্মচারী ও শিক্ষার্থীদের দরখাস্ত এখানে অনুমোদন করবেন।"
            : isStaff
              ? "প্রথমে বিকল্প/পরিচালনাকারী শিক্ষকের সম্মতির জন্য পাঠান। সম্মতি ছাড়া জমা/প্রিন্ট করা যাবে না; সম্মতি পেলে “জমা দিন” চাপলেই Admin-এর কাছে যাবে। অনুমোদনের পরই প্রিন্ট/PDF করা যাবে।"
                : "অগ্রিম বা পরে এসেও দরখাস্ত জমা দিতে পারবেন; প্রধান শিক্ষক অনুমোদন করবেন।"}
        </p>

        {isStaff && (
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            {[
              ["মোট নৈমিত্তিক ছুটি", CASUAL_LEAVE_TOTAL],
              ["ভোগ করেছেন", me?.usedDays ?? 0],
              ["বাকি আছে", me?.remainingDays ?? CASUAL_LEAVE_TOTAL],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-2xl bg-gradient-to-b from-emerald-700 to-emerald-900 px-2 py-4 text-white shadow ring-1 ring-amber-400/50"
              >
                <p className="text-3xl font-extrabold text-amber-300">
                  {toBengaliDigits(value)} দিন
                </p>
                <p className="mt-1 text-sm font-semibold">{label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-5 py-2.5 font-bold transition ${
                tab === t.id
                  ? "bg-emerald-700 text-white shadow"
                  : "bg-white text-emerald-900 ring-1 ring-emerald-200 hover:bg-emerald-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <section className="mt-6 print:mt-0">
          <div className="mb-3 flex flex-wrap items-center gap-2 print:hidden">
            <h2 className="mr-auto text-xl font-extrabold text-emerald-950">
              {selected.applicantName}-এর দরখাস্ত
            </h2>
            {selected.status === "consent_given" &&
              (selected.applicantId === myId ||
                myIds.includes(String(selected.applicantId))) && (
                <button
                  type="button"
                  disabled={busyId === selected._id}
                  onClick={() => act(selected, "final_submit")}
                  className="rounded-lg bg-emerald-700 px-4 py-2 font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  ✅ সম্মতি পাওয়া গেছে — জমা দিন
                </button>
              )}
            <button
              type="button"
              disabled={selected.status !== "approved"}
              title={
                selected.status !== "approved" ? PRINT_BLOCKED_MSG : undefined
              }
              onClick={() => printLetter(selected)}
              className="rounded-lg bg-emerald-700 px-4 py-2 font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              🖨️ প্রিন্ট করুন
            </button>
            <button
              type="button"
              disabled={selected.status !== "approved"}
              title={
                selected.status !== "approved" ? PRINT_BLOCKED_MSG : undefined
              }
              onClick={() =>
                downloadPdf(letterRef, selected.applicantName, selected)
              }
              className="rounded-lg bg-amber-500 px-4 py-2 font-bold text-white hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ⬇️ PDF ডাউনলোড
            </button>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="rounded-lg bg-white px-4 py-2 font-bold text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
            >
              বন্ধ করুন
            </button>
          </div>
          {selected.status === "rejected" && selected.rejectionReason && (
            <p className="mb-3 rounded-xl bg-red-50 px-4 py-2.5 font-semibold text-red-800 ring-1 ring-red-200 print:hidden">
              বাতিলের কারণ: {selected.rejectionReason}
            </p>
          )}
          {selected.status !== "approved" && (
            <p className="mb-3 rounded-xl bg-amber-50 px-4 py-2.5 font-semibold text-amber-800 ring-1 ring-amber-200 print:hidden">
              {selected.status === "pending_consent"
                ? "বিকল্প/পরিচালনাকারী শিক্ষকের সম্মতির অপেক্ষায় আছে। সম্মতি ছাড়া জমা/প্রিন্ট করা যাবে না।"
                : selected.status === "consent_given"
                  ? "সম্মতি পাওয়া গেছে। “আমার দরখাস্ত” থেকে জমা দিন চাপলেই Admin-এর কাছে যাবে; অনুমোদনের পর প্রিন্ট/PDF করা যাবে।"
                  : PRINT_BLOCKED_MSG}
            </p>
          )}
          <div
            ref={letterRef}
            className="leave-print-area rounded-2xl shadow ring-1 ring-gray-200"
          >
            <LeaveApplicationLetter app={selected} />
          </div>
        </section>
      )}

      {!selected && tab === "new" && (
        <section className="mt-6 grid items-start gap-6 print:mt-0 print:block lg:grid-cols-[minmax(0,420px)_1fr]">
          <div className="rounded-3xl bg-white p-5 shadow ring-1 ring-emerald-100 print:hidden">
            <h2 className="text-xl font-extrabold text-emerald-950">
              নতুন দরখাস্ত লিখুন
            </h2>
            <label className="mt-4 block font-bold text-gray-800">
              ছুটির কারণ <span className="text-red-600">*</span>
            </label>
            <select
              value={
                LEAVE_REASONS.includes(form.reason)
                  ? form.reason
                  : form.reason
                    ? OTHER_REASON
                    : ""
              }
              onChange={(e) => {
                const choice = e.target.value;
                setForm({
                  ...form,
                  reason:
                    choice === OTHER_REASON
                      ? LEAVE_REASONS.includes(form.reason)
                        ? ""
                        : form.reason
                      : choice,
                });
              }}
              className={inputCls}
            >
              <option value="">কারণ বেছে নিন</option>
              {LEAVE_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
              <option value={OTHER_REASON}>{OTHER_REASON} (নিজে লিখুন)</option>
            </select>
            <textarea
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              rows={2}
              placeholder="অথবা নিজের মতো করে কারণ লিখুন"
              className={`${inputCls} mt-2`}
            />
            <p className="mt-1 text-sm text-gray-500">
              তালিকা থেকে বেছে নিন, অথবা নিজে লিখুন; বেছে নেওয়ার পরও লেখা
              বদলানো যাবে। দরখাস্তে “… কারণে” আকারে বসবে।
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-bold text-gray-800">
                  ছুটি শুরুর তারিখ <span className="text-red-600">*</span>
                </label>
                <DateInput
                  value={form.fromDate}
                  onChange={(e) =>
                    setForm({ ...form, fromDate: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block font-bold text-gray-800">
                  ছুটি শেষের তারিখ <span className="text-red-600">*</span>
                </label>
                <DateInput
                  value={form.toDate}
                  onChange={(e) => setForm({ ...form, toDate: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            {days ? (
              <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-2.5 font-bold text-emerald-900 ring-1 ring-emerald-200">
                মোট ছুটি: {toBengaliDigits(days)} দিন
              </p>
            ) : null}
            {exceeds && (
              <p className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 font-bold text-red-700 ring-1 ring-red-200">
                সতর্কতা: ভোগকৃত {toBengaliDigits(me.usedDays)} দিনের সঙ্গে এই{" "}
                {toBengaliDigits(days)} দিন যোগ হলে বছরের মোট{" "}
                {toBengaliDigits(CASUAL_LEAVE_TOTAL)} দিনের বেশি হয়ে যাবে।
              </p>
            )}

            {isStaff && (
              <>
                <label className="mt-4 block font-bold text-gray-800">
                  {role === "admin"
                    ? "ছুটিকালীন বিদ্যালয় পরিচালনাকারী শিক্ষক"
                    : role === "teacher"
                      ? "বিকল্প শিক্ষক (যিনি ক্লাস নিবেন)"
                      : "বিকল্প শিক্ষক / দায়িত্বপ্রাপ্ত"}{" "}
                  <span className="text-red-600">*</span>
                </label>
                <select
                  value={form.substituteId}
                  onChange={(e) =>
                    setForm({ ...form, substituteId: e.target.value })
                  }
                  className={inputCls}
                >
                  <option value="">শিক্ষক বেছে নিন</option>
                  {teachers
                    .filter((t) => t.id !== myId)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                        {t.role === "admin" ? " (প্রধান শিক্ষক)" : ""}
                      </option>
                    ))}
                </select>
                <p className="mt-1 text-sm text-gray-500">
                  তিনি লগইন করে “অবগত হলাম” সম্মতি দিলে তাঁর স্বাক্ষর যুক্ত হবে;
                  সম্মতি ছাড়া দরখাস্ত “সম্মতির অপেক্ষায়” থাকবে।
                </p>
                {!me?.signature && (
                  <p className="mt-3 rounded-xl bg-amber-50 px-4 py-2.5 text-amber-800 ring-1 ring-amber-200">
                    আপনার প্রোফাইলে স্বাক্ষর দেওয়া নেই।{" "}
                    <Link href="/profile" className="font-bold underline">
                      প্রোফাইলে স্বাক্ষর আপলোড করুন
                    </Link>
                    , তাহলে দরখাস্তে নিজে থেকে বসবে।
                  </p>
                )}
              </>
            )}

            {role === "student" && (
              <>
                <label className="mt-4 block font-bold text-gray-800">
                  অভিভাবকের নাম (ঐচ্ছিক)
                </label>
                <input
                  value={form.guardianName}
                  onChange={(e) =>
                    setForm({ ...form, guardianName: e.target.value })
                  }
                  placeholder="অভিভাবকের নাম"
                  className={inputCls}
                />
              </>
            )}

            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={submit}
                className="flex-1 rounded-xl bg-emerald-700 px-5 py-3 font-extrabold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {submitting
                  ? "পাঠানো হচ্ছে…"
                  : role === "student"
                    ? "জমা দিন"
                    : "সম্মতির জন্য পাঠান"}
              </button>
              <button
                type="button"
                disabled
                title={PRINT_BLOCKED_MSG}
                onClick={() => printLetter(previewApp)}
                className="cursor-not-allowed rounded-xl bg-white px-5 py-3 font-bold text-emerald-900 opacity-40 ring-1 ring-emerald-300"
              >
                🖨️ প্রিন্ট
              </button>
              <button
                type="button"
                disabled
                title={PRINT_BLOCKED_MSG}
                onClick={() =>
                  downloadPdf(previewRef, me?.name || me?.student?.name, previewApp)
                }
                className="cursor-not-allowed rounded-xl bg-amber-500 px-5 py-3 font-bold text-white opacity-40"
              >
                ⬇️ PDF
              </button>
            </div>
            <p className="mt-3 rounded-xl bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-800 ring-1 ring-amber-200">
              {PRINT_BLOCKED_MSG}
            </p>
          </div>

          <div>
            <h2 className="mb-3 text-xl font-extrabold text-emerald-950 print:hidden">
              দরখাস্তের প্রিভিউ
            </h2>
            <div
              ref={previewRef}
              className="leave-print-area rounded-2xl shadow ring-1 ring-gray-200"
            >
              <LeaveApplicationLetter app={previewApp} />
            </div>
          </div>
        </section>
      )}

      {!selected && tab === "consent" && (
        <section className="mt-6 space-y-3 print:hidden">
          {consentPending.length === 0 ? (
            <p className="rounded-2xl bg-white p-6 text-center text-gray-600 ring-1 ring-emerald-100">
              সম্মতির অপেক্ষায় কোনো দরখাস্ত নেই।
            </p>
          ) : (
            <>
              <div className="space-y-3">{paginate(consentPending, consentPage, consentPageSize).paged.map(renderAppCard)}</div>
              <PaginationControls total={consentPending.length} shown={paginate(consentPending, consentPage, consentPageSize).paged.length} page={consentPage} pageSize={consentPageSize} onPageChange={setConsentPage} onPageSizeChange={setConsentPageSize} />
            </>
          )}
        </section>
      )}

      {!selected && tab === "list" && (
        <section className="mt-6 print:hidden">
          {role === "admin" && (
            <div className="mb-4 flex flex-wrap gap-3">
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                className="rounded-xl border border-gray-300 bg-white px-3 py-2.5 font-semibold"
                aria-label="অবস্থা অনুযায়ী বাছাই"
              >
                <option value="all">সব অবস্থা</option>
                {Object.entries(LEAVE_STATUS_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
              <input
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                placeholder="নাম বা মোবাইল নম্বর দিয়ে খুঁজুন"
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-900"
              />
              <select
                value={typeFilter}
                onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
                className="rounded-xl border border-gray-300 bg-white px-3 py-2.5 font-semibold"
                aria-label="ধরন অনুযায়ী বাছাই"
              >
                <option value="all">সব ধরন</option>
                {Object.entries(LEAVE_TYPE_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="space-y-3">
            {visibleApps.length === 0 ? (
              <p className="rounded-2xl bg-white p-6 text-center text-gray-600 ring-1 ring-emerald-100">
                কোনো দরখাস্ত নেই।
              </p>
            ) : (
              paginate(visibleApps, page, pageSize).paged.map(renderAppCard)
            )}
          </div>
          <PaginationControls total={visibleApps.length} shown={paginate(visibleApps, page, pageSize).paged.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </section>
      )}

      {cardPrint && (
        <div
          ref={cardLetterRef}
          aria-hidden="true"
          className="leave-print-area hidden print:block"
        >
          <LeaveApplicationLetter app={cardPrint.app} />
        </div>
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:hidden">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-xl font-extrabold text-red-800">
                দরখাস্ত বাতিল করুন
              </h2>
              <button
                type="button"
                aria-label="বন্ধ করুন"
                onClick={() => setRejectTarget(null)}
                className="rounded-full bg-gray-100 px-3 py-1 font-bold text-gray-700 hover:bg-gray-200"
              >
                ✕
              </button>
            </div>
            <p className="mt-1 text-gray-600">
              {rejectTarget.applicantName}-এর দরখাস্ত। বাতিলের কারণ আবেদনকারী
              তালিকা ও নোটিফিকেশনে দেখতে পাবেন।
            </p>
            <label className="mt-4 block font-bold text-gray-800">
              বাতিলের কারণ <span className="text-red-600">*</span>
            </label>
            <select
              value={
                REJECTION_REASONS.includes(rejectReason)
                  ? rejectReason
                  : rejectReason
                    ? OTHER_REASON
                    : ""
              }
              onChange={(e) => {
                const choice = e.target.value;
                setRejectReason(
                  choice === OTHER_REASON
                    ? REJECTION_REASONS.includes(rejectReason)
                      ? ""
                      : rejectReason
                    : choice
                );
              }}
              className={inputCls}
            >
              <option value="">কারণ বেছে নিন</option>
              {REJECTION_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
              <option value={OTHER_REASON}>{OTHER_REASON} (নিজে লিখুন)</option>
            </select>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="অথবা নিজের মতো করে বাতিলের কারণ লিখুন"
              className={`${inputCls} mt-2`}
            />
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                disabled={busyId === rejectTarget._id || !rejectReason.trim()}
                onClick={() =>
                  act(rejectTarget, "reject", {
                    rejectionReason: rejectReason.trim(),
                  })
                }
                className="flex-1 rounded-xl bg-red-600 px-5 py-3 font-extrabold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                বাতিল করুন
              </button>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-xl bg-white px-5 py-3 font-bold text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
              >
                ফিরে যান
              </button>
            </div>
            {!rejectReason.trim() && (
              <p className="mt-2 text-sm font-semibold text-red-700">
                বাতিলের কারণ বেছে নিন অথবা লিখুন।
              </p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
