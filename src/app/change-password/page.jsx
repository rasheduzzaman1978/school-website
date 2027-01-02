"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import PasswordInput from "@/components/PasswordInput";
import { performLogout } from "@/lib/logout";
import { normalizePasswordDigits } from "@/lib/studentId";

const inputCls =
  "h-12 w-full rounded-xl border border-gray-300 bg-white px-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-emerald-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-white";

// প্রথম লগইনে বাধ্যতামূলক পাসওয়ার্ড বদল: অস্থায়ী/কমন পাসওয়ার্ড
// দিয়ে ঢুকলে নিজের নতুন পাসওয়ার্ড না বসানো পর্যন্ত সাইটের
// অন্য কোথাও যাওয়া যাবে না।
export default function ChangePasswordPage() {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) {
        router.replace("/login");
        return;
      }
      const data = await res.json().catch(() => null);
      if (!data?.mustChangePassword) {
        router.replace("/dashboard");
        return;
      }
      setMe(data);
    })();
  }, [router]);

  const submit = async (e) => {
    e.preventDefault();
    const current = normalizePasswordDigits(form.currentPassword);
    const next = normalizePasswordDigits(form.newPassword);
    const confirm = normalizePasswordDigits(form.confirmPassword);
    if (next.length < 8)
      return toast.error("নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।");
    if (next !== confirm)
      return toast.error("নতুন পাসওয়ার্ড দুইবার একই হতে হবে।");
    if (next === current || next === form.currentPassword)
      return toast.error(
        "নতুন পাসওয়ার্ড অস্থায়ী পাসওয়ার্ডের মতোই দেওয়া যাবে না। নিজের আলাদা পাসওয়ার্ড দিন।"
      );
    setBusy(true);
    const res = await fetch("/api/me/password-changed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      }),
    });
    const data = await res.json().catch(() => null);
    setBusy(false);
    if (!res.ok) {
      return toast.error(data?.message || "পাসওয়ার্ড বদলানো যায়নি। আবার চেষ্টা করুন।");
    }
    toast.success("পাসওয়ার্ড বদলানো হয়েছে। এখন থেকে নিজের নতুন পাসওয়ার্ড দিয়ে লগইন করবেন।");
    router.replace("/dashboard");
    router.refresh();
  };

  if (!me) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">লোড হচ্ছে…</div>
    );
  }

  return (
    <section className="relative flex min-h-[70vh] items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-700 to-teal-600 px-4 py-10">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-amber-300/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl" />
      <div className="relative w-full max-w-md rounded-3xl border-t-8 border-amber-400 bg-white/95 p-6 shadow-2xl backdrop-blur dark:bg-slate-900/95 sm:p-8">
        <div className="text-center">
          <div className="text-5xl">🔑</div>
          <h1 className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
            নিজের নতুন পাসওয়ার্ড বসান
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
            আসসালামু আলাইকুম{me.user?.name ? `, ${me.user.name}` : ""}।
            আপনি অস্থায়ী পাসওয়ার্ড দিয়ে লগইন করেছেন। নিরাপত্তার জন্য
            নিজের আলাদা নতুন পাসওয়ার্ড বসানো বাধ্যতামূলক — না বসালে
            সাইট ব্যবহার করা যাবে না। নতুন পাসওয়ার্ড কারও সঙ্গে
            শেয়ার করবেন না।
          </p>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-semibold">
              অস্থায়ী পাসওয়ার্ড <span className="text-red-600">*</span>
            </label>
            <PasswordInput
              required
              autoFocus
              label="অস্থায়ী পাসওয়ার্ড"
              placeholder="প্রধান শিক্ষকের দেওয়া অস্থায়ী পাসওয়ার্ড"
              value={form.currentPassword}
              onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">
              নতুন পাসওয়ার্ড <span className="text-red-600">*</span>
            </label>
            <PasswordInput
              required
              label="নতুন পাসওয়ার্ড"
              placeholder="কমপক্ষে ৮ অক্ষর (অক্ষর ও সংখ্যা মিলিয়ে দিন)"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">
              নতুন পাসওয়ার্ড আবার <span className="text-red-600">*</span>
            </label>
            <PasswordInput
              required
              label="নতুন পাসওয়ার্ড আবার"
              placeholder="নতুন পাসওয়ার্ডটি আবার লিখুন"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className={inputCls}
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="h-12 w-full rounded-xl bg-emerald-600 font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {busy ? "বসানো হচ্ছে…" : "নতুন পাসওয়ার্ড বসান"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => performLogout()}
          className="mt-4 w-full text-center text-sm font-semibold text-red-600 hover:underline"
        >
          লগআউট করুন
        </button>
      </div>
    </section>
  );
}
