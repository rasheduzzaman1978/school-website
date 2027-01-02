"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FiArchive,
  FiArrowRight,
  FiBell,
  FiCalendar,
  FiCheck,
  FiRotateCcw,
  FiSearch,
  FiX,
} from "react-icons/fi";

import {
  activeNotices,
  notices as allNotices,
  noticeCategories as categories,
} from "@/lib/notices";
import { toBengaliDigits } from "@/lib/studentId";

const CATEGORY_COLORS = {
  সাধারণ: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  ভর্তি: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200",
  পরীক্ষা: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200",
  ছুটি: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
};

export default function NoticesPage() {
  const [activeCategory, setActiveCategory] = useState("সকল");
  const [searchTerm, setSearchTerm] = useState("");
  const [state, setState] = useState({
    loggedIn: false,
    role: null,
    readIds: [],
    dismissedIds: [],
    archivedIds: [],
  });
  const [showArchived, setShowArchived] = useState(false);

  const loadState = useCallback(async () => {
    try {
      const res = await fetch("/api/notices/state", { cache: "no-store" });
      if (res.ok) setState(await res.json());
    } catch {}
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const post = async (noticeId, action) => {
    await fetch("/api/notices/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ noticeId, action }),
    }).catch(() => {});
  };

  const isAdmin = state.role === "admin";
  const dbArchived = useMemo(
    () => new Set(state.archivedIds || []),
    [state.archivedIds]
  );
  const readSet = useMemo(() => new Set(state.readIds || []), [state.readIds]);
  const dismissedSet = useMemo(
    () => new Set(state.dismissedIds || []),
    [state.dismissedIds]
  );

  // আর্কাইভ: কোডে আর্কাইভ করা + Admin-এর আর্কাইভ করা
  const archivedList = useMemo(
    () =>
      allNotices.filter((n) => n.archived || dbArchived.has(n.id)),
    [dbArchived]
  );
  const visiblePool = showArchived && isAdmin
    ? archivedList
    : activeNotices.filter((n) => !dbArchived.has(n.id));

  const filteredNotices = visiblePool.filter((notice) => {
    if (!showArchived && dismissedSet.has(notice.id)) return false;
    const matchesCategory =
      activeCategory === "সকল" || notice.category === activeCategory;
    const matchesSearch =
      notice.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      notice.content.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const unreadCount = state.loggedIn
    ? visiblePool.filter(
        (n) => !readSet.has(n.id) && !dismissedSet.has(n.id)
      ).length
    : 0;
  const dismissedCount = activeNotices.filter((n) =>
    dismissedSet.has(n.id)
  ).length;

  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleDateString("bn-BD", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  const dateParts = (dateStr) => {
    const d = new Date(dateStr);
    return {
      day: toBengaliDigits(d.getDate()),
      month: d.toLocaleDateString("bn-BD", { month: "short" }),
      year: toBengaliDigits(d.getFullYear()),
    };
  };

  const dismiss = (notice) => {
    setState((s) => ({
      ...s,
      dismissedIds: [...(s.dismissedIds || []), notice.id],
      readIds: [...new Set([...(s.readIds || []), notice.id])],
    }));
    post(notice.id, "dismiss");
  };
  const archiveToggle = (notice) => {
    const archived = notice.archived || dbArchived.has(notice.id);
    if (notice.archived && archived) {
      // কোডে আর্কাইভ করা নোটিশ ফেরাতে হলে কোড বদলাতে হবে
      alert("এই নোটিশটি স্থায়ীভাবে আর্কাইভ করা হয়েছে।");
      return;
    }
    setState((s) => ({
      ...s,
      archivedIds: archived
        ? (s.archivedIds || []).filter((id) => id !== notice.id)
        : [...(s.archivedIds || []), notice.id],
    }));
    post(notice.id, archived ? "unarchive" : "archive");
  };
  const restoreAll = () => {
    setState((s) => ({ ...s, dismissedIds: [] }));
    post(1, "restore-all");
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-emerald-50 via-slate-50 to-slate-50 px-4 py-10 dark:from-zinc-950 dark:via-zinc-950 dark:to-zinc-950">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 p-8 text-white shadow-xl">
          <FiBell className="pointer-events-none absolute -right-6 -top-6 rotate-12 text-[160px] text-white/10" />
          <h1 className="flex items-center gap-3 text-2xl font-bold md:text-4xl">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20">
              <FiBell className="text-2xl" />
            </span>
            নোটিশ বোর্ড
          </h1>
          <p className="mt-3 text-white/90">
            গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ের সর্বশেষ ঘোষণাগুলো
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-white/20 px-3 py-1 font-medium">
              মোট নোটিশ: {toBengaliDigits(visiblePool.length)}টি
            </span>
            {state.loggedIn && unreadCount > 0 && (
              <span className="rounded-full bg-amber-400 px-3 py-1 font-bold text-amber-950">
                নতুন: {toBengaliDigits(unreadCount)}টি
              </span>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowArchived((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 font-medium transition hover:bg-white/30"
              >
                <FiArchive size={14} />
                {showArchived
                  ? "চলমান নোটিশ দেখুন"
                  : `আর্কাইভ দেখুন (${toBengaliDigits(archivedList.length)}টি)`}
              </button>
            )}
            {state.loggedIn && dismissedCount > 0 && !showArchived && (
              <button
                type="button"
                onClick={restoreAll}
                className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 font-medium transition hover:bg-white/30"
              >
                <FiRotateCcw size={14} />
                কেটে দেওয়া {toBengaliDigits(dismissedCount)}টি ফিরিয়ে আনুন
              </button>
            )}
          </div>
        </div>

        {/* Search & Filter */}
        <div className="mb-8 rounded-3xl border border-emerald-100 bg-white p-5 shadow-md dark:border-zinc-800 dark:bg-zinc-900">
          <div className="relative mb-4">
            <FiSearch
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={20}
            />
            <input
              type="text"
              placeholder="নোটিশ খুঁজুন (শিরোনাম বা বিষয়)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-slate-900 placeholder-slate-400 transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-emerald-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  activeCategory === cat
                    ? "bg-emerald-700 text-white shadow-md"
                    : "bg-slate-100 text-slate-700 hover:bg-emerald-100 dark:bg-zinc-800 dark:text-slate-300 dark:hover:bg-emerald-900/30"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {showArchived && isAdmin && (
          <p className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-900/20 dark:text-amber-200">
            আর্কাইভ করা নোটিশ সাধারণ দর্শনার্থীরা দেখতে পান না। শুধু Admin
            এখানে দেখতে ও ফিরিয়ে আনতে পারবেন।
          </p>
        )}

        {/* Notices */}
        <div className="space-y-5">
          {filteredNotices.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-16 text-center dark:border-zinc-700 dark:bg-zinc-900">
              <FiBell className="mx-auto mb-4 text-6xl text-slate-300 dark:text-zinc-600" />
              <h3 className="mb-2 text-xl font-semibold text-slate-700 dark:text-slate-300">
                কোনো নোটিশ পাওয়া যায়নি
              </h3>
              <p className="text-slate-500 dark:text-slate-400">
                {showArchived
                  ? "আর্কাইভে কোনো নোটিশ নেই।"
                  : "আপনার খোঁজা ক্যাটাগরি বা শব্দের সাথে মিলে কোনো নোটিশ নেই।"}
              </p>
            </div>
          ) : (
            filteredNotices.map((notice) => {
              const parts = dateParts(notice.publishDate);
              const isRead = readSet.has(notice.id);
              const isArchived = notice.archived || dbArchived.has(notice.id);
              return (
                <article
                  key={notice.id}
                  className={`group relative overflow-hidden rounded-3xl border bg-white shadow-md transition duration-300 hover:-translate-y-0.5 hover:shadow-xl dark:bg-zinc-900 ${
                    notice.isImportant && !isArchived
                      ? "border-amber-300 ring-1 ring-amber-200 dark:border-amber-800 dark:ring-amber-900"
                      : "border-slate-200 dark:border-zinc-800"
                  } ${state.loggedIn && isRead ? "opacity-80" : ""}`}
                >
                  <span
                    className={`absolute inset-y-0 left-0 w-1.5 ${
                      notice.isImportant && !isArchived
                        ? "bg-gradient-to-b from-amber-400 to-orange-500"
                        : "bg-gradient-to-b from-emerald-500 to-teal-600"
                    }`}
                  />
                  {state.loggedIn && !showArchived && (
                    <button
                      type="button"
                      aria-label="নোটিশ কেটে দিন"
                      title="কেটে দিন"
                      onClick={() => dismiss(notice)}
                      className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/40"
                    >
                      <FiX size={16} />
                    </button>
                  )}
                  <div className="flex gap-4 p-5 pl-6 md:gap-6 md:p-6 md:pl-8">
                    <div className="hidden shrink-0 sm:block">
                      <div className="flex h-20 w-[4.5rem] flex-col items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-md">
                        <span className="text-2xl font-bold leading-none">
                          {parts.day}
                        </span>
                        <span className="mt-1 text-xs">{parts.month}</span>
                        <span className="text-[11px] text-white/80">
                          {parts.year}
                        </span>
                      </div>
                    </div>
                    <div className="min-w-0 flex-1 pr-6">
                      <div className="mb-2.5 flex flex-wrap items-center gap-2">
                        {notice.isImportant && !isArchived && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                            <FiBell size={12} /> গুরুত্বপূর্ণ
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            CATEGORY_COLORS[notice.category] ||
                            "bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-slate-300"
                          }`}
                        >
                          {notice.category}
                        </span>
                        <span className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
                          <FiCalendar size={14} />
                          প্রকাশ: {formatDate(notice.publishDate)}
                        </span>
                        {state.loggedIn &&
                          (isRead ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                              <FiCheck size={12} /> পড়া হয়েছে
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700 dark:bg-red-900/40 dark:text-red-200">
                              <span className="h-2 w-2 rounded-full bg-red-500" />
                              নতুন
                            </span>
                          ))}
                        {isArchived && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-zinc-700 dark:text-slate-200">
                            <FiArchive size={12} /> আর্কাইভ
                          </span>
                        )}
                      </div>

                      {isArchived ? (
                        <h2 className="mb-2 text-lg font-bold text-slate-800 dark:text-slate-100 md:text-xl">
                          {notice.title}
                        </h2>
                      ) : (
                        <Link href={`/notices/${notice.id}`}>
                          <h2 className="mb-2 text-lg font-bold text-slate-800 transition group-hover:text-emerald-800 dark:text-slate-100 dark:group-hover:text-emerald-300 md:text-xl">
                            {notice.title}
                          </h2>
                        </Link>
                      )}
                      <p className="line-clamp-2 leading-relaxed text-slate-600 dark:text-slate-300">
                        {notice.content.replace(/\s+/g, " ").substring(0, 220)}
                        {notice.content.length > 220 ? "…" : ""}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        {!isArchived && (
                          <Link
                            href={`/notices/${notice.id}`}
                            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 font-medium text-white transition hover:bg-emerald-800"
                          >
                            বিস্তারিত পড়ুন <FiArrowRight size={16} />
                          </Link>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => archiveToggle(notice)}
                            className="inline-flex items-center gap-1 rounded-xl border border-amber-300 px-4 py-2 font-medium text-amber-800 transition hover:bg-amber-50 dark:border-amber-800 dark:text-amber-200 dark:hover:bg-amber-900/30"
                          >
                            <FiArchive size={15} />
                            {isArchived
                              ? "আর্কাইভ থেকে ফিরিয়ে আনুন"
                              : "আর্কাইভ করুন"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
}
