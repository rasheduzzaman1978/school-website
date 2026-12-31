"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FaLock } from "react-icons/fa";

import { permissionMessage } from "@/lib/roles";

// অনুমতি না থাকলে সুন্দর অ্যালার্ট মডাল (সবুজ-সোনালি থিম)
export function PermissionModal({ message, needLogin, onClose }) {
  if (!message) return null;
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4 print:hidden"
      onClick={onClose}
      role="alertdialog"
      aria-modal="true"
      aria-label={message}
    >
      <div
        className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-[#04122d]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-green-800 via-green-700 to-emerald-600 px-6 py-5 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-2xl text-amber-300 ring-2 ring-amber-300/60">
            <FaLock />
          </span>
        </div>
        <div className="px-6 py-5 text-center">
          <p className="text-lg font-bold text-slate-800 dark:text-white">
            {message}
          </p>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-300">
            {needLogin
              ? "লগইন করলেই আপনার অনুমতি অনুযায়ী এই পেজটি ব্যবহার করতে পারবেন।"
              : "আপনার বর্তমান অ্যাকাউন্টে এই পেজটি ব্যবহারের অনুমতি নেই।"}
          </p>
          <div className="mt-5 flex gap-3">
            {needLogin ? (
              <Link
                href="/login"
                onClick={onClose}
                className="flex-1 rounded-xl bg-green-700 px-4 py-2.5 font-bold text-white transition hover:bg-green-800"
              >
                লগইন করুন
              </Link>
            ) : (
              <Link
                href="/dashboard"
                onClick={onClose}
                className="flex-1 rounded-xl bg-green-700 px-4 py-2.5 font-bold text-white transition hover:bg-green-800"
              >
                ড্যাশবোর্ডে যান
              </Link>
            )}
            <button
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              ঠিক আছে
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// সরাসরি লিংকে সুরক্ষিত পেজে এলে একই বার্তা কার্ড আকারে দেখায়।
// roles: যেসব ভূমিকা এই পেজ ব্যবহার করতে পারবে।
export function PermissionGuard({ roles, children }) {
  const [state, setState] = useState({ loading: true, role: null });

  useEffect(() => {
    let alive = true;
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive) setState({ loading: false, role: d?.role || null });
      })
      .catch(() => {
        if (alive) setState({ loading: false, role: null });
      });
    return () => {
      alive = false;
    };
  }, []);

  if (state.loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-slate-500">
        লোড হচ্ছে…
      </div>
    );
  }

  if (!roles.includes(state.role)) {
    const message = permissionMessage(state.role, roles);
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 print:hidden">
        <div className="overflow-hidden rounded-3xl border border-amber-200 bg-white shadow-lg dark:border-slate-700 dark:bg-[#04122d]">
          <div className="bg-gradient-to-r from-green-800 via-green-700 to-emerald-600 px-6 py-6 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/15 text-3xl text-amber-300 ring-2 ring-amber-300/60">
              <FaLock />
            </span>
          </div>
          <div className="px-6 py-7 text-center">
            <p className="text-xl font-bold text-slate-800 dark:text-white">
              {message}
            </p>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-300">
              {!state.role
                ? "লগইন করলেই আপনার অনুমতি অনুযায়ী এই পেজটি ব্যবহার করতে পারবেন।"
                : "আপনার বর্তমান অ্যাকাউন্টে এই পেজটি ব্যবহারের অনুমতি নেই।"}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              {!state.role ? (
                <Link
                  href="/login"
                  className="rounded-xl bg-green-700 px-6 py-2.5 font-bold text-white transition hover:bg-green-800"
                >
                  লগইন করুন
                </Link>
              ) : (
                <Link
                  href="/dashboard"
                  className="rounded-xl bg-green-700 px-6 py-2.5 font-bold text-white transition hover:bg-green-800"
                >
                  ড্যাশবোর্ডে যান
                </Link>
              )}
              <Link
                href="/"
                className="rounded-xl border border-slate-300 px-6 py-2.5 font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                হোম পেজ
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
