"use client";

// লগইন/পাসওয়ার্ড রিসেট পেজের সাধারণ সবুজ-সোনালি কাঠামো
export default function AuthShell({ title, children }) {
  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-700 to-teal-600 px-4 py-10">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-amber-300/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl" />
      <div className="relative w-full max-w-md rounded-3xl border-t-8 border-amber-400 bg-white/95 p-6 shadow-2xl backdrop-blur dark:bg-slate-900/95 sm:p-8">
        <div className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="বিদ্যালয়ের লোগো" className="mx-auto h-20 w-20 rounded-full border-4 border-amber-400 object-cover shadow-lg" />
          <p className="mt-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300">গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়</p>
          <h1 className="mt-1 text-3xl font-extrabold text-gray-900 dark:text-white">{title}</h1>
        </div>
        {children}
      </div>
    </section>
  );
}

export const authInputCls =
  "h-12 w-full rounded-xl border border-gray-300 bg-white px-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-emerald-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-white";

export const authButtonCls =
  "h-12 w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 font-bold text-white shadow-lg shadow-emerald-600/30 transition hover:brightness-110 disabled:opacity-50";

// পাসওয়ার্ড রিসেট ও Google লগইন
