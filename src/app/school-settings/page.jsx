"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { PageLoader, Spinner } from "@/components/Loader";
import { toastError, toastSuccess } from "@/lib/toast";
import {
  DEFAULT_SCHOOL_SETTINGS,
  isDefaultSchoolSettings,
} from "@/lib/schoolSettings";
import { SCHOOL_LOGO } from "@/lib/schoolLogo";
import { DEFAULT_ACADEMIC_YEAR } from "@/lib/current-academic-year";

const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-green-600 dark:border-slate-600 dark:bg-slate-800 dark:text-white";
const labelCls =
  "mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200";

const FIELDS = [
  ["name", "বিদ্যালয়ের নাম", "যেমন: গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়"],
  ["address", "ঠিকানা", "গ্রাম, ডাকঘর, উপজেলা, জেলা"],
  ["established", "স্থাপিত (সন)", "যেমন: ১৯২৯"],
  ["emisCode", "EMIS Code", "যেমন: 91115010701"],
  ["schoolCode", "School Code", "যেমন: ১১৭৮৫৩"],
  ["email", "Email", "যেমন: ggps1929@gmail.com"],
];

// লোগো ছোট করে (সর্বোচ্চ 400px) সাদা পটভূমিতে সংরক্ষণযোগ্য আকারে আনা
function resizeLogo(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, 400 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      let dataUrl = canvas.toDataURL("image/png");
      if (dataUrl.length > 300000) dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      resolve(dataUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("ছবি পড়া যায়নি"));
    };
    img.src = url;
  });
}

export default function SchoolSettingsPage() {
  const { data: session, isPending } = authClient.useSession();
  const [form, setForm] = useState({ ...DEFAULT_SCHOOL_SETTINGS });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [academicYear, setAcademicYear] = useState(
    String(DEFAULT_ACADEMIC_YEAR)
  );
  const [yearSaving, setYearSaving] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    fetch("/api/academic-year", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.year) setAcademicYear(String(d.year));
      })
      .catch(() => {});
  }, []);

  const saveAcademicYear = async () => {
    setYearSaving(true);
    try {
      const res = await fetch("/api/academic-year", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: academicYear }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "সংরক্ষণ করা যায়নি");
      setAcademicYear(String(data.year));
      toastSuccess("বর্তমান শিক্ষাবর্ষ সংরক্ষণ হয়েছে");
    } catch (err) {
      toastError(err.message);
    } finally {
      setYearSaving(false);
    }
  };

  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/school-settings", {
          cache: "no-store",
        });
        const data = await res.json().catch(() => null);
        if (!cancelled && res.ok && data?.data) {
          setForm({ ...DEFAULT_SCHOOL_SETTINGS, ...data.data });
        } else if (!cancelled) {
          setError(
            data?.message ||
              "সংরক্ষিত তথ্য আনা যায়নি; ডিফল্ট তথ্য দেখানো হচ্ছে।"
          );
        }
      } catch {
        if (!cancelled)
          setError("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি; একটু পরে আবার চেষ্টা করুন।");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  if (isPending) return <PageLoader />;

  if (!session?.user) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="mb-3 text-2xl font-bold">বিদ্যালয়ের তথ্য সেটিংস</h1>
        <p className="mb-6 text-slate-600 dark:text-slate-300">
          এই পেজ ব্যবহার করতে আগে লগইন করুন।
        </p>
        <Link
          href="/login"
          className="inline-block rounded-xl bg-green-600 px-6 py-3 font-bold text-white hover:bg-green-700"
        >
          লগইন করুন
        </Link>
      </main>
    );
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const isDefault = isDefaultSchoolSettings(form);

  const onLogo = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toastError("শুধু ছবি ফাইল বাছাই করুন");
      return;
    }
    try {
      const dataUrl = await resizeLogo(file);
      setForm((prev) => ({ ...prev, logo: dataUrl }));
    } catch {
      toastError("লোগোর ছবি পড়া যায়নি; অন্য ছবি দিয়ে চেষ্টা করুন");
    }
  };

  const save = async () => {
    for (const [key, label] of FIELDS) {
      if (!String(form[key] || "").trim()) {
        toastError(`${label} দেওয়া আবশ্যক`);
        return;
      }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      toastError("সঠিক Email ঠিকানা দিন");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/school-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          address: form.address.trim(),
          established: form.established.trim(),
          emisCode: form.emisCode.trim(),
          schoolCode: form.schoolCode.trim(),
          email: form.email.trim(),
          logo: form.logo || null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "সংরক্ষণ করা যায়নি");
      if (data?.data) setForm({ ...DEFAULT_SCHOOL_SETTINGS, ...data.data });
      toastSuccess("বিদ্যালয়ের তথ্য সংরক্ষণ হয়েছে");
    } catch (err) {
      setError(err.message);
      toastError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-extrabold text-green-800 dark:text-green-300">
        বিদ্যালয়ের তথ্য সেটিংস
      </h1>
      <p className="mb-6 text-slate-600 dark:text-slate-300">
        এখানে বিদ্যালয়ের নাম, ঠিকানা, স্থাপিত সন, EMIS Code, School Code,
        Email ও লোগো বদলানো যাবে। সংরক্ষণ করলে প্রশংসাপত্র, প্রত্যয়নপত্র ও
        ছাড়পত্রের উপরের হেডারে এই তথ্যই আসবে। তথ্য ডিফল্ট অবস্থায় থাকলে
        আগের ব্যানার ছবিটাই হুবহু থাকবে।
      </p>

      {loading ? (
        <PageLoader />
      ) : (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-red-700 dark:bg-red-950 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map(([key, label, placeholder]) => (
              <div key={key} className={key === "name" || key === "address" ? "sm:col-span-2" : ""}>
                <label className={labelCls}>
                  {label} <span className="text-red-600">*</span>
                </label>
                <input
                  className={inputCls}
                  value={form[key] || ""}
                  onChange={set(key)}
                  placeholder={placeholder}
                />
              </div>
            ))}
          </div>

          <div>
            <label className={labelCls}>বিদ্যালয়ের লোগো</label>
            <div className="flex flex-wrap items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={form.logo || SCHOOL_LOGO}
                alt="বিদ্যালয়ের লোগো"
                className="h-20 w-20 rounded-full border border-slate-200 bg-white object-contain p-1"
              />
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="rounded-xl bg-green-600 px-4 py-2 font-semibold text-white hover:bg-green-700"
                  >
                    লোগো আপলোড করুন
                  </button>
                  {form.logo && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, logo: null })}
                      className="rounded-xl border border-red-300 px-4 py-2 font-semibold text-red-600 hover:bg-red-50"
                    >
                      লোগো সরান
                    </button>
                  )}
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {form.logo
                    ? "নিজের আপলোড করা লোগো ব্যবহার হবে।"
                    : "লোগো আপলোড না করলে বর্তমান লোগোটাই থাকবে।"}
                </p>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onLogo}
              />
            </div>
          </div>

          <div>
            <p className={labelCls}>সনদপত্রের হেডার যেমন দেখাবে</p>
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-center">
              {isDefault ? (
                <p className="py-3 text-slate-600">
                  ডিফল্ট তথ্য — সনদপত্রে আগের ব্যানার ছবিটাই হুবহু আসবে।
                </p>
              ) : (
                <div className="flex items-center justify-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.logo || SCHOOL_LOGO}
                    alt=""
                    className="h-16 w-16 shrink-0 rounded-full bg-white object-contain"
                  />
                  <div className="text-center">
                    <p className="text-xl font-extrabold text-green-800">
                      {form.name}
                    </p>
                    <p className="text-sm text-slate-700">{form.address}</p>
                    <p className="text-[13px] text-slate-700">
                      স্থাপিত: {form.established} খ্রিষ্টাব্দ, EMIS Code:{" "}
                      {form.emisCode}, School Code: {form.schoolCode}, Email:{" "}
                      {form.email}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-green-700 px-6 py-3 font-bold text-white hover:bg-green-800 disabled:opacity-60"
            >
              {saving && <Spinner />}
              সংরক্ষণ করুন
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...DEFAULT_SCHOOL_SETTINGS })}
              className="rounded-xl border border-slate-300 px-6 py-3 font-semibold hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800"
            >
              ডিফল্ট তথ্যে ফিরুন
            </button>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            “ডিফল্ট তথ্যে ফিরুন” চাপার পর সংরক্ষণ করলে আগের ব্যানারসহ
            গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ের তথ্যে ফিরে যাবে।
          </p>

          <div className="border-t border-slate-200 pt-5 dark:border-slate-700">
            <label className={labelCls}>বর্তমান শিক্ষাবর্ষ</label>
            <div className="flex flex-wrap items-center gap-3">
              <select
                className={`${inputCls} w-40`}
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
              >
                {[2025, 2026, 2027, 2028, 2029, 2030, 2031].map((y) => (
                  <option key={y} value={y}>
                    {String(y).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d])}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={saveAcademicYear}
                disabled={yearSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-green-700 px-5 py-2.5 font-bold text-white hover:bg-green-800 disabled:opacity-60"
              >
                {yearSaving && <Spinner />}
                শিক্ষাবর্ষ সংরক্ষণ করুন
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              শিক্ষার্থী তথ্য, হাজিরা, ফলাফল ও শিক্ষার্থী সংখ্যা এই শিক্ষাবর্ষ
              ধরে দেখাবে। প্রমোশন না হওয়া পর্যন্ত ২০২৬-ই রাখুন; প্রমোশন শেষ
              হলে এখান থেকে পরের শিক্ষাবর্ষ করে দিন।
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
