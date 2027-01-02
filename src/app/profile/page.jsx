"use client";

import Link from "next/link";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { ROLE_LABELS } from "@/lib/roles";
import { mobileError } from "@/lib/mobile";
import { toBengaliDigits, normalizePasswordDigits } from "@/lib/studentId";
import PasswordInput from "@/components/PasswordInput";
import ProfileImageUpload from "@/components/ProfileImageUpload";

const inputCls =
  "h-11 w-full rounded-lg border border-slate-300 px-3 text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-white";

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: "", mobile: "", email: "", photo: null, signature: null });
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });

  const load = useCallback(async () => {
    setLoadError("");
    let res;
    try {
      res = await fetch("/api/profile", { cache: "no-store" });
    } catch {
      setLoadError("সার্ভারের সঙ্গে যোগাযোগ করা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।");
      return;
    }
    if (res.status === 401) return router.replace("/login");
    if (res.status === 403) {
      toast.error("এই প্রোফাইলের অনুমতি আপনার নেই।");
      return router.replace("/dashboard");
    }
    const data = await res.json().catch(() => null);
    if (!data?.profile) {
      setLoadError(data?.message || "প্রোফাইল লোড করা যায়নি। আবার চেষ্টা করুন।");
      return;
    }
    if (data?.profile) {
      setProfile(data.profile);
      setForm({
        name: data.profile.name || "",
        mobile: data.profile.mobile || "",
        email: data.profile.email || "",
        photo: data.profile.photo || null,
        signature: data.profile.signature || null,
      });
    }
  }, [router]);

  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    const mErr = mobileError(form.mobile);
    if (mErr) return toast.error(mErr);
    const email = form.email.trim().toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return toast.error("সঠিক ইমেইল ঠিকানা দিন (যেমন: name@gmail.com)।");
    if (!email && profile?.email)
      return toast.error("ইমেইল মুছে ফেলা যাবে না। বদলাতে চাইলে নতুন ইমেইল লিখুন।");
    setBusy(true);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => null);
    setBusy(false);
    if (res.ok) {
      toast.success(data?.message || "প্রোফাইল হালনাগাদ হয়েছে।");
      load();
      router.refresh();
    } else toast.error(data?.message || "হালনাগাদ করা যায়নি।");
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (normalizePasswordDigits(pwForm.newPassword) !== normalizePasswordDigits(pwForm.confirmPassword))
      return toast.error("নতুন পাসওয়ার্ড দুইবার একই হতে হবে।");
    if (pwForm.newPassword.length < 8)
      return toast.error("পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।");
    if (normalizePasswordDigits(pwForm.newPassword) === normalizePasswordDigits(pwForm.currentPassword))
      return toast.error("নতুন পাসওয়ার্ড আগের পাসওয়ার্ডের মতোই দেওয়া যাবে না।");
    const res = await fetch("/api/me/password-changed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) return toast.error(data?.message || "বর্তমান পাসওয়ার্ড সঠিক নয়।");
    toast.success("পাসওয়ার্ড বদলানো হয়েছে।");
    setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
  };

  if (!profile) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        {loadError ? (
          <>
            <p className="text-red-600">{loadError}</p>
            <button onClick={load} className="mt-4 rounded-lg bg-emerald-700 px-5 py-2 font-semibold text-white">আবার চেষ্টা করুন</button>
          </>
        ) : (
          "লোড হচ্ছে…"
        )}
      </div>
    );
  }

  const mErr = mobileError(form.mobile);

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <div className="rounded-3xl bg-gradient-to-r from-emerald-800 via-emerald-600 to-teal-500 p-6 shadow-lg sm:p-8">
        <h1 className="text-3xl font-extrabold text-white sm:text-4xl">👤 আমার প্রোফাইল</h1>
        <p className="mt-2 font-medium text-emerald-50">
          {profile.name} · {ROLE_LABELS[profile.role] || profile.role}
          {profile.email ? ` · ${profile.email}` : ""}
        </p>
        {["admin", "teacher"].includes(profile.role) && (
          <Link href="/teacher-profile" className="mt-4 inline-block rounded-xl bg-amber-400 px-4 py-2 font-bold text-emerald-950 hover:bg-amber-300">
            🧑‍🏫 {profile.role === "admin" ? "শিক্ষক তথ্য ব্যবস্থাপনা" : "আমার তথ্য ও রুটিন"}
          </Link>
        )}
      </div>

      <form onSubmit={save} className="mt-8 rounded-2xl border-t-4 border-amber-400 bg-white p-5 shadow-md dark:bg-white/[0.04]">
        <h2 className="text-xl font-bold">তথ্য, ছবি ও স্বাক্ষর</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-semibold">নাম <span className="text-red-600">*</span></label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">মোবাইল নম্বর</label>
              <input inputMode="numeric" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className={`${inputCls} ${mErr ? "border-red-500" : ""}`} placeholder="০১৭১৬৬৫১৯৪৬" />
              {mErr ? (
                <p className="mt-1 text-xs font-medium text-red-600">{mErr}</p>
              ) : (
                form.mobile && <p className="mt-1 text-xs text-slate-500">{toBengaliDigits(form.mobile)} — এই নম্বর দিয়েও লগইন করা যাবে।</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">ইমেইল</label>
              <input type="email" inputMode="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} placeholder="name@gmail.com" />
              <p className="mt-1 text-xs text-slate-500">এই ইমেইল দিয়েও লগইন করা যাবে, পাসওয়ার্ড ভুলে গেলে রিসেট লিংকও এই ইমেইলে যাবে।</p>
            </div>
            <ProfileImageUpload
              label="আমার ছবি"
              hint="শিক্ষক পেজে ও ড্যাশবোর্ডে দেখাবে।"
              value={form.photo}
              onChange={(photo) => setForm({ ...form, photo })}
              kind="photo"
            />
          </div>
          <ProfileImageUpload
            label="আমার স্বাক্ষর"
            hint="সাদা কাগজে কলমে স্বাক্ষর করে ছবি তুলে আপলোড করুন। স্বাক্ষর শুধু লগইন অবস্থায় সনদপত্রে দেখা যাবে, বাইরের কেউ দেখতে পাবে না।"
            value={form.signature}
            onChange={(signature) => setForm({ ...form, signature })}
            kind="signature"
          />
        </div>
        <button disabled={busy} className="mt-6 rounded-lg bg-emerald-600 px-6 py-2.5 font-semibold text-white disabled:opacity-50">
          {busy ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}
        </button>
      </form>

      <form id="password" onSubmit={changePassword} className="mt-6 scroll-mt-28 rounded-2xl border-t-4 border-amber-400 bg-white p-5 shadow-md dark:bg-white/[0.04]">
        <h2 className="text-xl font-bold">পাসওয়ার্ড বদলান</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <PasswordInput required placeholder="বর্তমান পাসওয়ার্ড" value={pwForm.currentPassword}
            onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} className={inputCls} />
          <PasswordInput required placeholder="নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)" value={pwForm.newPassword}
            onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} className={inputCls} />
          <PasswordInput required placeholder="নতুন পাসওয়ার্ড আবার" value={pwForm.confirmPassword}
            onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} className={inputCls} />
        </div>
        <button className="mt-4 rounded-lg bg-emerald-600 px-6 py-2.5 font-semibold text-white">পাসওয়ার্ড বদলান</button>
      </form>
    </section>
  );
}
