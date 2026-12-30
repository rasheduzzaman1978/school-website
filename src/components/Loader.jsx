"use client";

import { useEffect, useState } from "react";

export function Spinner({ className = "h-5 w-5" }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
    />
  );
}

export function ButtonSpinner({ label }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Spinner className="h-4 w-4" />
      {label}
    </span>
  );
}

// দেরি হলে (সার্ভার ঘুম থেকে জাগলে) বাড়তি বার্তা দেখায়
export function SlowHint({ afterMs = 3000 }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), afterMs);
    return () => clearTimeout(t);
  }, [afterMs]);
  if (!slow) return null;
  return (
    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
      সার্ভার জাগতে একটু সময় লাগতে পারে, অনুগ্রহ করে অপেক্ষা করুন…
    </p>
  );
}

export function PageLoader({ title = "তথ্য লোড হচ্ছে…" }) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-16 text-center print:hidden">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300">
        <Spinner className="h-8 w-8" />
      </div>
      <p className="mt-5 text-lg font-bold text-slate-700 dark:text-slate-200">
        {title}
      </p>
      <SlowHint />
      <div className="mx-auto mt-10 max-w-3xl space-y-3" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-12 animate-pulse rounded-2xl bg-white shadow-sm dark:bg-[#04122d]"
          />
        ))}
      </div>
    </main>
  );
}

export function SkeletonRows({ rows = 5 }) {
  return (
    <div className="space-y-3 p-4 print:hidden" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="h-12 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
        />
      ))}
    </div>
  );
}
