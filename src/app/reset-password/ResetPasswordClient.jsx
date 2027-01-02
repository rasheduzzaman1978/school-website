"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { authClient } from "@/lib/auth-client";
import AuthShell, { authInputCls, authButtonCls } from "@/components/AuthShell";
import { normalizePasswordDigits } from "@/lib/studentId";

function PasswordField({ label, value, onChange, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{label} <span className="text-red-500">*</span></label>
      <div className="relative">
        <input required aria-label={label} type={show ? "text" : "password"} autoComplete={autoComplete}
          placeholder="কমপক্ষে ৮ অক্ষর" value={value} onChange={onChange}
          className={`${authInputCls} pr-12`} />
        <button type="button" onClick={() => setShow(!show)}
          aria-label={show ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখান"}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-emerald-600">
          {show ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
        </button>
      </div>
    </div>
  );
}

export default function ResetPasswordClient() {
  const router = useRouter();
  const [token, setToken] = useState(null);
  const [invalid, setInvalid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("token");
    if (!t || params.get("error")) setInvalid(true);
    else setToken(t);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।");
      return;
    }
    if (normalizePasswordDigits(password) !== normalizePasswordDigits(confirm)) {
      toast.error("দুই জায়গায় একই পাসওয়ার্ড লিখুন।");
      return;
    }
    setLoading(true);
    const { error } = await authClient.resetPassword({
      newPassword: normalizePasswordDigits(password),
      token,
    });
    setLoading(false);
    if (error) {
      toast.error("লিংকটির মেয়াদ শেষ হয়ে গেছে বা আগেই ব্যবহার হয়েছে। নতুন লিংক চান।");
      setInvalid(true);
      return;
    }
    toast.success("পাসওয়ার্ড বদলানো হয়েছে। নতুন পাসওয়ার্ড দিয়ে লগইন করুন।");
    router.replace("/login");
  };

  return (
    <AuthShell title="নতুন পাসওয়ার্ড বসান">
      {invalid ? (
        <div className="mt-6 space-y-4 text-center">
          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-5 dark:border-red-500/30 dark:bg-red-500/10">
            <p className="font-semibold text-red-700 dark:text-red-300">
              এই লিংকটি আর কার্যকর নয়।
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300">
              লিংকের মেয়াদ শেষ হয়ে গেছে অথবা আগেই ব্যবহার হয়েছে। নতুন লিংক চেয়ে নিন।
            </p>
          </div>
          <Link href="/forgot-password" className="inline-block font-semibold text-emerald-700 hover:underline dark:text-emerald-300">
            নতুন রিসেট লিংক চান
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <PasswordField label="নতুন পাসওয়ার্ড" value={password} autoComplete="new-password"
            onChange={(e) => setPassword(e.target.value)} />
          <PasswordField label="নতুন পাসওয়ার্ড আবার লিখুন" value={confirm} autoComplete="new-password"
            onChange={(e) => setConfirm(e.target.value)} />
          <button disabled={loading || !token} className={authButtonCls}>
            {loading ? "অপেক্ষা করুন…" : "পাসওয়ার্ড বদলান"}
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
