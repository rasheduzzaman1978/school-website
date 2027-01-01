"use client";

// সব তালিকা পেজের অভিন্ন পেজিনেশন: প্রতি পৃষ্ঠায় ১০, ২০, ৫০, ১০০, সব।
// pageSize হতে পারে "10" | "20" | "50" | "100" | "all"।

import { toBengaliDigits } from "@/lib/studentId";

export const PAGE_SIZE_OPTIONS = ["10", "20", "50", "100", "all"];

export function paginate(items, page, pageSize) {
  const total = items.length;
  if (pageSize === "all") {
    return { paged: items, totalPages: 1, safePage: 1, total };
  }
  const size = Number(pageSize) || 10;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const safePage = Math.min(Math.max(1, page), totalPages);
  return {
    paged: items.slice((safePage - 1) * size, safePage * size),
    totalPages,
    safePage,
    total,
  };
}

export default function PaginationControls({
  total,
  shown,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  unit = "টি",
}) {
  const totalPages =
    pageSize === "all"
      ? 1
      : Math.max(1, Math.ceil(total / (Number(pageSize) || 10)));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const numbers = [];
  const start = Math.max(1, Math.min(safePage - 2, totalPages - 4));
  for (let i = start; i <= Math.min(totalPages, start + 4); i++) numbers.push(i);

  const btn =
    "rounded-lg border border-slate-300 px-3 py-1.5 font-bold text-slate-700 disabled:opacity-40 dark:border-slate-600 dark:text-slate-200";

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
        প্রতি পৃষ্ঠায়
        <select
          aria-label="প্রতি পৃষ্ঠায় কতটি"
          value={pageSize}
          onChange={(e) => {
            onPageSizeChange(e.target.value);
            onPageChange(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
        >
          <option value="10">১০</option>
          <option value="20">২০</option>
          <option value="50">৫০</option>
          <option value="100">১০০</option>
          <option value="all">সব</option>
        </select>
      </label>

      <p className="text-sm text-slate-600 dark:text-slate-300">
        মোট {toBengaliDigits(total)}
        {unit}র মধ্যে {toBengaliDigits(shown)}
        {unit} দেখানো হচ্ছে
        {pageSize !== "all" &&
          total > 0 &&
          ` — পৃষ্ঠা ${toBengaliDigits(safePage)} / ${toBengaliDigits(totalPages)}`}
      </p>

      {totalPages > 1 && (
        <nav className="flex flex-wrap items-center gap-1.5" aria-label="পেজিনেশন">
          <button
            type="button"
            className={btn}
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            ← আগের
          </button>
          {numbers.map((n) => (
            <button
              key={n}
              type="button"
              aria-current={n === safePage ? "page" : undefined}
              onClick={() => onPageChange(n)}
              className={
                n === safePage
                  ? "rounded-lg bg-green-700 px-3 py-1.5 font-bold text-white"
                  : btn
              }
            >
              {toBengaliDigits(n)}
            </button>
          ))}
          <button
            type="button"
            className={btn}
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            পরের →
          </button>
        </nav>
      )}
    </div>
  );
}
