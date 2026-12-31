"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import AuthShell, { authInputCls, authButtonCls } from "@/components/AuthShell";

export default function ForgotPasswordClient() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await authClient.requestPasswordReset({
      email: email.trim().toLowerCase(),
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      toast.error("কিছু একটা সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।");
      return;
    }
    // নিরাপত্তার জন্য অ্যাকাউন্ট থাকুক বা না থাকুক একই বার্তা দেখানো হয়
    setSent(true);
  };

  return (
    <AuthShell title="পাসওয়ার্ড ভুলে গেছেন?">
      {sent ? (
        <div className="mt-6 space-y-4 text-center">
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-amber-50 px-5 py-5 dark:border-emerald-500/30 dark:from-emerald-500/10 dark:to-amber-500/10">
            <p className="text-4xl" aria-hidden="true">✉️</p>
            <p className="mt-2 font-semibold text-emerald-800 dark:text-emerald-200">
              এই ইমেইলে অ্যাকাউন্ট থাকলে পাসওয়ার্ড বদলানোর লিংক পাঠানো হয়েছে।
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300">
              ইনবক্স (ও স্প্যাম ফোল্ডার) দেখুন। লিংকটি ১ ঘণ্টা কার্যকর থাকবে।
            </p>
          </div>
          <Link href="/login" className="inline-block font-semibold text-emerald-700 hover:underline dark:text-emerald-300">
            লগইন পেজে ফিরুন
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <p className="text-center text-sm text-slate-500 dark:text-zinc-300">
            আপনার অ্যাকাউন্টের ইমেইল লিখুন। পাসওয়ার্ড বদলানোর লিংক ওই ইমেইলে পাঠানো হবে।
          </p>
          <div>
            <label className="mb-1 block text-sm font-medium">ইমেইল <span className="text-red-500">*</span></label>
            <input required type="email" aria-label="ইমেইল" autoComplete="email" placeholder="যেমন: ggps1929@gmail.com" value={email}
              onChange={(e) => setEmail(e.target.value)} className={authInputCls} />
          </div>
          <button disabled={loading} className={authButtonCls}>
            {loading ? "পাঠানো হচ্ছে…" : "রিসেট লিংক পাঠান"}
          </button>
          <p className="text-center text-sm">
            <Link href="/login" className="font-semibold text-emerald-700 hover:underline dark:text-emerald-300">
              লগইন পেজে ফিরুন
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
