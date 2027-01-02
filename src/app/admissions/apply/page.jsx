"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import AdmissionFormPrint from "@/components/AdmissionFormPrint";
import { CLASS_OPTIONS } from "@/lib/classes";
import { mobileError, normalizeMobile } from "@/lib/mobile";
import { downloadElementAsPdf } from "@/lib/downloadPdf";
import DateInput from "@/components/DateInput";
import VillageSelect from "@/components/VillageSelect";
import { toIsoDate } from "@/lib/bengaliDateWords";
import { MOBILE_ACCOUNT_OPTIONS } from "@/lib/mobileAccounts";

const API_URL = "https://goyhatta-gps-server.onrender.com";
const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const initial = {
  applicationDate: new Date().toISOString().slice(0, 10),
  classApplying: "", gender: "ছেলে", studentNameBn: "", studentNameEn: "",
  siblingsCount: "", dateOfBirth: "", birthRegistrationNo: "",
  fatherName: "", fatherNid: "", motherName: "", motherNid: "",
  guardianName: "", guardianRelation: "",
  permanentVillage: "", permanentPostOffice: "", permanentUpazila: "উল্লাপাড়া", permanentDistrict: "সিরাজগঞ্জ",
  currentVillage: "", currentPostOffice: "", currentUpazila: "", currentDistrict: "",
  bloodGroup: "", previousSchool: "", motherMobile: "", fatherMobile: "",
  motherMobileAccounts: [], fatherMobileAccounts: [],
};

const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 dark:border-slate-600 dark:bg-slate-900 dark:text-white";
const labelCls = "mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200";
const Star = () => <span className="text-red-600"> *</span>;

// সংখ্যা-শুধু ঘর: বাংলা/ইংরেজি ডিজিট ছাড়া কিছু ঢুকবে না
const onlyDigits = (v, max) =>
  String(v || "").replace(/[^0-9০-৯]/g, "").slice(0, max);
const digitCount = (v) => String(v || "").replace(/[^0-9০-৯]/g, "").length;
const nidError = (v) => {
  const n = digitCount(v);
  return n === 0 || n === 10 || n === 17
    ? ""
    : "১০ অথবা ১৭ ডিজিটের হতে হবে";
};

// Field must live OUTSIDE the page component: defining it inside made React
// remount every input on each keystroke, losing focus after one character.
function Field({ label, k, required, type = "text", placeholder, form, set, mobile = false, nid = false, digitsOnly = false, maxDigits }) {
  const err = mobile ? mobileError(form[k]) : nid ? nidError(form[k]) : "";
  const numeric = mobile || nid || digitsOnly;
  const cap = mobile ? 11 : nid ? 17 : maxDigits;
  const handleChange = (e) => {
    if (!numeric) return set(k)(e);
    // মোবাইল: ১১ ডিজিটের বেশি ঢুকবেই না (+880 দিলে বাড়তি অংশ বাদ)
    let v = onlyDigits(e.target.value, mobile ? 13 : cap || 20);
    if (mobile) {
      const en = v.replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d));
      if (en.startsWith("880") && en.length > 11) v = onlyDigits("0" + en.slice(3), 11);
      else v = onlyDigits(v, 11);
    }
    set(k)({ target: { value: v } });
  };
  if (type === "date") {
    return (
      <div>
        <label className={labelCls}>{label}{required && <Star />}</label>
        <DateInput className={inputCls} value={form[k]} onChange={set(k)} />
      </div>
    );
  }
  return (
    <div>
      <label className={labelCls}>{label}{required && <Star />}</label>
      <input type={type} value={form[k]} onChange={handleChange} placeholder={placeholder}
        inputMode={numeric ? "numeric" : undefined} maxLength={cap}
        className={`${inputCls} ${err ? "border-red-500 focus:border-red-500" : ""}`} />
      {err && <p className="mt-1 text-xs font-semibold text-red-600">{err}</p>}
    </div>
  );
}

// মোবাইল নম্বরে কোন কোন অ্যাকাউন্ট আছে — যেগুলো আছে টিক দেবেন (ঐচ্ছিক)
function MobileAccountsField({ form, setForm, k }) {
  const selected = Array.isArray(form[k]) ? form[k] : [];
  const toggle = (value) =>
    setForm((f) => {
      const cur = Array.isArray(f[k]) ? f[k] : [];
      return {
        ...f,
        [k]: cur.includes(value)
          ? cur.filter((v) => v !== value)
          : [...cur, value],
      };
    });
  return (
    <div className="mt-2">
      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
        এই নম্বরে কোন কোন অ্যাকাউন্ট আছে? (যেগুলো আছে টিক দিন)
      </p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {MOBILE_ACCOUNT_OPTIONS.map((o) => {
          const checked = selected.includes(o.value);
          return (
            <label
              key={o.value}
              className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold ${
                checked
                  ? "border-green-700 bg-green-700 text-white"
                  : "border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(o.value)}
                className="h-4 w-4 accent-green-700"
              />
              {o.label}
            </label>
          );
        })}
      </div>
    </div>
  );
}

export default function AdmissionApplyPage() {
  const [form, setForm] = useState(initial);
  const [sameAddress, setSameAddress] = useState(false);
  const [photoUrl, setPhotoUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [referenceNo, setReferenceNo] = useState("");
  const printRef = useRef(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const effective = sameAddress
    ? { ...form, currentVillage: form.permanentVillage, currentPostOffice: form.permanentPostOffice, currentUpazila: form.permanentUpazila, currentDistrict: form.permanentDistrict }
    : form;

  const validate = () => {
    if (!form.studentNameBn.trim()) return "শিক্ষার্থীর নাম (বাংলায়) দিন";
    if (!form.classApplying) return "ভর্তির শ্রেণি বাছাই করুন";
    if (form.dateOfBirth && !toIsoDate(form.dateOfBirth))
      return "জন্ম তারিখ সঠিকভাবে লিখুন (যেমন: ১২-০৬-২০১৬)";
    if (form.applicationDate && !toIsoDate(form.applicationDate))
      return "তারিখ সঠিকভাবে লিখুন (যেমন: ৩১-১২-২০২৬)";
    if (!form.fatherName.trim()) return "পিতার নাম দিন";
    if (!form.motherName.trim()) return "মাতার নাম দিন";
    if (!form.motherMobile.trim() && !form.fatherMobile.trim())
      return "মায়ের অথবা বাবার মোবাইল নম্বর দিন";
    const mErr = mobileError(form.motherMobile) || mobileError(form.fatherMobile);
    if (mErr) return mErr;
    if (nidError(form.birthRegistrationNo))
      return "জন্ম নিবন্ধন নম্বর ১০ অথবা ১৭ ডিজিটের হতে হবে";
    if (nidError(form.fatherNid))
      return "পিতার আইডি নম্বর ১০ অথবা ১৭ ডিজিটের হতে হবে";
    if (nidError(form.motherNid))
      return "মাতার আইডি নম্বর ১০ অথবা ১৭ ডিজিটের হতে হবে";
    return "";
  };

  const handleSubmit = async () => {
    const err = validate();
    if (err) { toast.error(err); return; }
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/admission-applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...effective,
          dateOfBirth: toIsoDate(effective.dateOfBirth) || "",
          applicationDate: toIsoDate(effective.applicationDate) || "",
          motherMobile: normalizeMobile(effective.motherMobile),
          fatherMobile: normalizeMobile(effective.fatherMobile),
          motherMobileAccounts: normalizeMobile(effective.motherMobile)
            ? effective.motherMobileAccounts
            : [],
          fatherMobileAccounts: normalizeMobile(effective.fatherMobile)
            ? effective.fatherMobileAccounts
            : [],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "আবেদন জমা দেওয়া যায়নি");
      setReferenceNo(data.referenceNo || "");
      toast.success(`আবেদন জমা হয়েছে। আবেদন নম্বর: ${data.referenceNo}`);
    } catch (e) {
      toast.error(e.message || "সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePdf = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadElementAsPdf(printRef.current, {
        filename: "admission-form.pdf",
        orientation: "portrait",
        width: 794,
      });
      toast.success("ভর্তি ফরমের PDF ডাউনলোড হয়েছে।");
    } catch (e) {
      toast.error(`PDF তৈরি করা যায়নি। ${e?.message || "আবার চেষ্টা করুন।"}`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 dark:bg-[#020817]">
      <div className="mx-auto max-w-4xl">
        <div className="print:hidden">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white md:text-3xl">অনলাইনে ভর্তি ফরম পূরণ করুন</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            ফরমটি পূরণ করে <b>জমা দিন</b> বাটনে বিদ্যালয়ে পাঠাতে পারবেন, আবার <b>প্রিন্ট</b> বা
            <b> PDF ডাউনলোড</b> করে কাগজপত্রসহ অফিসেও জমা দিতে পারবেন। লাল তারকা (<span className="text-red-600">*</span>) দেওয়া ঘরগুলো পূরণ করা আবশ্যক।
            মোবাইল/আইডি নম্বর বাংলা বা ইংরেজি সংখ্যায় লেখা যাবে।
          </p>
          {referenceNo && (
            <div className="mt-4 rounded-2xl border border-green-300 bg-green-50 p-4 font-semibold text-green-800 dark:border-green-800 dark:bg-green-900/20 dark:text-green-200">
              ✅ আপনার আবেদন সফলভাবে জমা হয়েছে। আবেদন নম্বর: {referenceNo} — নম্বরটি সংরক্ষণ করুন।
              জন্মনিবন্ধন কার্ডের ফটোকপি, ১ কপি পাসপোর্ট সাইজের ছবি ও পিতা-মাতার আইডি কার্ডের ফটোকপিসহ বিদ্যালয় অফিসে যোগাযোগ করুন।
            </div>
          )}

          <div className="mt-6 space-y-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 md:p-7">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field form={form} set={set} label="তারিখ" k="applicationDate" type="date" />
              <div>
                <label className={labelCls}>ভর্তির শ্রেণি<Star /></label>
                <select value={form.classApplying} onChange={set("classApplying")} className={inputCls}>
                  <option value="">শ্রেণি বাছাই করুন</option>
                  {CLASS_OPTIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>পুত্র / কন্যা</label>
                <select value={form.gender} onChange={set("gender")} className={inputCls}>
                  <option value="ছেলে">পুত্র (ছাত্র)</option>
                  <option value="মেয়ে">কন্যা (ছাত্রী)</option>
                </select>
              </div>
            </div>

            <h2 className="border-b pb-1 font-bold text-green-800 dark:text-green-300">শিক্ষার্থীর তথ্য</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field form={form} set={set} label="ছাত্র/ছাত্রীর নাম (বাংলায়)" k="studentNameBn" required />
              <Field form={form} set={set} label="ছাত্র/ছাত্রীর নাম (ইংরেজিতে)" k="studentNameEn" />
              <Field form={form} set={set} digitsOnly maxDigits={2} label="ভাই-বোনের সংখ্যা" k="siblingsCount" placeholder="যেমন: ২" />
              <Field form={form} set={set} label="জন্ম তারিখ" k="dateOfBirth" type="date" />
              <Field form={form} set={set} nid label="জন্ম নিবন্ধন নম্বর" k="birthRegistrationNo" placeholder="১০ অথবা ১৭ ডিজিট" />
              <div>
                <label className={labelCls}>রক্তের গ্রুপ</label>
                <select value={form.bloodGroup} onChange={set("bloodGroup")} className={inputCls}>
                  <option value="">বাছাই করুন</option>
                  {BLOOD.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <Field form={form} set={set} label="পূর্বের বিদ্যালয়ের নাম (যদি থাকে)" k="previousSchool" />
              <div>
                <label className={labelCls}>শিক্ষার্থীর ছবি (প্রিন্ট/PDF-এর জন্য)</label>
                <input type="file" accept="image/*" className={inputCls}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setPhotoUrl(URL.createObjectURL(file));
                  }} />
                <p className="mt-1 text-xs text-slate-500">ছবিটি শুধু আপনার ডিভাইসেই থাকে, সার্ভারে পাঠানো হয় না। প্রিন্ট ও PDF-এ ছবির বাক্সে বসবে।</p>
              </div>
            </div>

            <h2 className="border-b pb-1 font-bold text-green-800 dark:text-green-300">পিতা-মাতা ও অভিভাবক</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field form={form} set={set} label="পিতার নাম" k="fatherName" required />
              <Field form={form} set={set} nid label="পিতার আইডি নম্বর" k="fatherNid" placeholder="১০ অথবা ১৭ ডিজিট" />
              <Field form={form} set={set} label="মাতার নাম" k="motherName" required />
              <Field form={form} set={set} nid label="মাতার আইডি নম্বর" k="motherNid" placeholder="১০ অথবা ১৭ ডিজিট" />
              <Field form={form} set={set} label="অভিভাবকের নাম (পিতার অবর্তমানে)" k="guardianName" />
              <Field form={form} set={set} label="অভিভাবকের সঙ্গে সম্পর্ক" k="guardianRelation" />
              <div>
                <Field form={form} set={set} mobile label="মায়ের মোবাইল নম্বর" k="motherMobile" placeholder="০১৭১৬৬৫১৯৪৬" />
                <MobileAccountsField form={form} setForm={setForm} k="motherMobileAccounts" />
              </div>
              <div>
                <Field form={form} set={set} mobile label="বাবার মোবাইল নম্বর" k="fatherMobile" placeholder="০১৭১৬৬৫১৯৪৬" />
                <MobileAccountsField form={form} setForm={setForm} k="fatherMobileAccounts" />
              </div>
            </div>

            <h2 className="border-b pb-1 font-bold text-green-800 dark:text-green-300">স্থায়ী ঠিকানা</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <VillageSelect label="গ্রাম" labelCls={labelCls} inputCls={inputCls} value={form.permanentVillage} onChange={(v) => setForm((f) => ({ ...f, permanentVillage: v }))} />
              <Field form={form} set={set} label="ডাকঘর" k="permanentPostOffice" />
              <Field form={form} set={set} label="উপজেলা" k="permanentUpazila" />
              <Field form={form} set={set} label="জেলা" k="permanentDistrict" />
            </div>

            <h2 className="border-b pb-1 font-bold text-green-800 dark:text-green-300">বর্তমান ঠিকানা</h2>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <input type="checkbox" checked={sameAddress} onChange={(e) => setSameAddress(e.target.checked)} className="h-4 w-4" />
              স্থায়ী ঠিকানার মতোই
            </label>
            {!sameAddress && (
              <div className="grid gap-4 sm:grid-cols-2">
                <VillageSelect label="গ্রাম" labelCls={labelCls} inputCls={inputCls} value={form.currentVillage} onChange={(v) => setForm((f) => ({ ...f, currentVillage: v }))} />
                <Field form={form} set={set} label="ডাকঘর" k="currentPostOffice" />
                <Field form={form} set={set} label="উপজেলা" k="currentUpazila" />
                <Field form={form} set={set} label="জেলা" k="currentDistrict" />
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <button onClick={handleSubmit} disabled={submitting}
                className="rounded-xl bg-green-700 px-7 py-3 font-bold text-white shadow hover:bg-green-800 disabled:opacity-60">
                {submitting ? "জমা হচ্ছে…" : "✅ জমা দিন"}
              </button>
              <button onClick={() => window.print()}
                className="rounded-xl bg-blue-700 px-7 py-3 font-bold text-white shadow hover:bg-blue-800">🖨️ প্রিন্ট করুন</button>
              <button onClick={handlePdf} disabled={downloading}
                className="rounded-xl bg-slate-800 px-7 py-3 font-bold text-white shadow hover:bg-slate-900 disabled:opacity-60">
                {downloading ? "PDF তৈরি হচ্ছে…" : "⬇️ PDF ডাউনলোড"}
              </button>
              <Link href="/admissions" className="rounded-xl border border-slate-300 px-7 py-3 font-bold text-slate-700 dark:border-slate-600 dark:text-slate-200">← ভর্তি পেজ</Link>
            </div>
          </div>

          <h2 className="mt-8 text-lg font-bold text-slate-800 dark:text-slate-100">ফরমের প্রিভিউ (প্রিন্ট/PDF-এ এমনই আসবে)</h2>
        </div>

        <div ref={printRef} className="mt-3 overflow-x-auto rounded-lg border border-slate-300 shadow-sm">
          <AdmissionFormPrint data={effective} photoUrl={photoUrl} referenceNo={referenceNo} />
        </div>
      </div>
    </main>
  );
}
