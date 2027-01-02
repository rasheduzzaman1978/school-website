"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { FiBell, FiClock, FiEye, FiArrowRight, FiFileText } from "react-icons/fi";

import { notices, noticeCategories as categories } from "@/lib/notices";

export default function NoticesPage() {
  const [activeCategory, setActiveCategory] = useState("সকল");
  const [searchTerm, setSearchTerm] = useState("");

  const filteredNotices = notices.filter((notice) => {
    const matchesCategory =
      activeCategory === "সকল" || notice.category === activeCategory;
    const matchesSearch =
      notice.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      notice.content.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const formatDate = (dateStr) => {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateStr).toLocaleDateString('bn-BD', options);
  };

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-zinc-950 py-10 px-4 transition-colors duration-300">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-10 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 p-8 text-white shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold flex items-center gap-3">
                <FiBell className="text-3xl" />
                নোটিশ বোর্ড
              </h1>
              <p className="mt-2 text-white/90">
                গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ের সর্বশেষ ঘোষণাগুলো
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                href="/contact"
                className="bg-white/20 hover:bg-white/30 text-white px-5 py-2.5 rounded-xl font-medium transition-colors"
              >
                যোগাযোগ করুন
              </Link>
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="mb-8 rounded-2xl bg-white dark:bg-zinc-900 p-5 shadow-md border border-slate-200 dark:border-zinc-800">
          {/* Search */}
          <div className="mb-4">
            <label htmlFor="search" className="sr-only">
              নোটিশ খুঁজুন
            </label>
            <div className="relative">
              <FiFileText className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={20} />
              <input
                id="search"
                type="text"
                placeholder="নোটিশ খুঁজুন (শিরোনাম, বিষয়, তারিখ)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-slate-300 dark:border-zinc-700 rounded-xl bg-white dark:bg-zinc-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
              />
            </div>
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  activeCategory === cat
                    ? "bg-amber-600 text-white shadow-md"
                    : "bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-slate-300 hover:bg-amber-100 dark:hover:bg-amber-900/30"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Notices Grid */}
        <div className="space-y-5">
          {filteredNotices.length === 0 ? (
            <div className="text-center py-16">
              <FiBell className="mx-auto text-6xl text-slate-300 dark:text-slate-600 mb-4" />
              <h3 className="text-xl font-semibold text-slate-700 dark:text-slate-300 mb-2">
                কোনো নোটিশ পাওয়া যায়নি
              </h3>
              <p className="text-slate-500 dark:text-slate-400">
                আপনার খোঁজা ক্যাটাগরি বা শব্দের সাথে মিলে কোনো নোটিশ নেই।
              </p>
            </div>
          ) : (
            filteredNotices.map((notice) => (
              <article
                key={notice.id}
                className={`rounded-2xl bg-white dark:bg-zinc-900 shadow-md border ${
                  notice.isImportant
                    ? "border-amber-300 dark:border-amber-700 shadow-amber-100/50 dark:shadow-amber-900/20"
                    : "border-slate-200 dark:border-zinc-800"
                } overflow-hidden hover:shadow-xl transition-all duration-300 ${
                  notice.isImportant ? "ring-2 ring-amber-200 dark:ring-amber-800" : ""
                }`}
              >
                <div className={`p-6 ${
                  notice.isImportant ? "bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20" : ""
                }`}>
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-3 mb-3">
                        {notice.isImportant && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 rounded-full text-xs font-medium">
                            <FiBell size={12} /> গুরুত্বপূর্ণ
                          </span>
                        )}
                        <span className="px-2.5 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 rounded-full text-xs font-medium">
                          {notice.category}
                        </span>
                        <span className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
                          <FiClock size={14} />
                          প্রকাশ: {formatDate(notice.publishDate)}
                        </span>
                        <span className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
                          <FiEye size={14} />
                          {notice.views} দেখা
                        </span>
                      </div>

                      <h2 className="text-xl md:text-2xl font-bold text-slate-800 dark:text-slate-100 mb-3">
                        {notice.title}
                      </h2>

                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                        {notice.content.substring(0, 200)}...
                      </p>
                    </div>

                    <div className="flex-shrink-0">
                      <Link
                        href={`/notices/${notice.id}`}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-medium rounded-xl transition-colors"
                      >
                        বিস্তারিত পড়ুন
                        <FiArrowRight size={16} />
                      </Link>
                    </div>
                  </div>

                  {notice.attachments.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-200 dark:border-zinc-700">
                      <div className="flex flex-wrap gap-2">
                        {notice.attachments.map((att, idx) => (
                          <a
                            key={idx}
                            href={`/downloads/${att}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 rounded-lg text-sm hover:bg-blue-200 transition"
                          >
                            <FiFileText size={14} />
                            {att}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            ))
          )}
        </div>

        {/* Pagination (Demo) */}
        {filteredNotices.length > 3 && (
          <div className="mt-10 flex justify-center gap-2">
            <button className="px-4 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition">
              ← আগের
            </button>
            <button className="px-4 py-2 bg-amber-600 text-white rounded-lg">১</button>
            <button className="px-4 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition">
              ২
            </button>
            <button className="px-4 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition">
              ৩
            </button>
            <button className="px-4 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition">
              পরের →
            </button>
          </div>
        )}
      </div>
    </main>
  );
}