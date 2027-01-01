"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import { toBengaliDigits } from "@/lib/studentId";
import { formatDobBn } from "@/lib/bengaliDateWords";
import PaginationControls, { paginate } from "@/components/PaginationControls";

const dateLabel = (value) => {
  if (!value) return "—";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return "—";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(dt)
      .map((p) => [p.type, p.value])
  );
  const iso = `${parts.year}-${parts.month}-${parts.day}`;
  const hour24 = Number(parts.hour) % 24;
  const period =
    hour24 < 5
      ? "রাত"
      : hour24 < 7
        ? "ভোর"
        : hour24 < 12
          ? "সকাল"
          : hour24 < 16
            ? "দুপুর"
            : hour24 < 18
              ? "বিকাল"
              : hour24 < 20
                ? "সন্ধ্যা"
                : "রাত";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const time = `${period} ${toBengaliDigits(hour12)}:${toBengaliDigits(parts.minute)}`;
  return `${formatDobBn(iso)}, ${time}`;
};

export default function FeedbackMessagesPage() {
  const { data: session, isPending } = authClient.useSession();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState("10");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/feedback", { cache: "no-store" });
      const data = await res.json().catch(() => []);
      if (!res.ok)
        throw new Error(data.message || "বার্তার তালিকা আনা যায়নি");
      setMessages(Array.isArray(data) ? data : []);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session?.user) load();
    else if (!isPending) setLoading(false);
  }, [session, isPending, load]);

  const remove = async (msg) => {
    if (!window.confirm(`${msg.name}-এর বার্তাটি মুছে ফেলবেন?`)) return;
    try {
      const res = await fetch(`/api/feedback/${msg._id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "মুছে ফেলা যায়নি");
      toast.success("বার্তাটি মুছে ফেলা হয়েছে");
      setMessages((list) => list.filter((m) => m._id !== msg._id));
    } catch (e) {
      toast.error(e.message);
    }
  };

  if (isPending || loading) {
    return (
      <main className="px-4 py-16 text-center text-slate-600 dark:text-slate-300">
        তথ্য লোড হচ্ছে…
      </main>
    );
  }
  if (!session?.user) {
    return (
      <main className="px-4 py-16 text-center">
        <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">
          প্রাপ্ত পরামর্শ বার্তা দেখতে আগে লগইন করুন।
        </p>
        <Link
          href="/login"
          className="mt-4 inline-block rounded-xl bg-green-700 px-6 py-3 font-bold text-white"
        >
          লগইন করুন
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 dark:bg-[#020817]">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          প্রাপ্ত পরামর্শ বার্তা
        </h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          মোট {toBengaliDigits(messages.length)}টি বার্তা। পরামর্শ বাক্স থেকে
          পাঠানো মতামত এখানে জমা থাকে।
        </p>

        {messages.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
            এখনো কোনো বার্তা আসেনি।
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {paginate(messages, page, pageSize).paged.map((msg) => (
              <article
                key={msg._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-slate-900 dark:text-white">
                      {msg.name}
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {dateLabel(msg.createdAt)}
                      {msg.mobile && (
                        <>
                          {" · "}
                          <a
                            href={`tel:+88${msg.mobile}`}
                            className="font-medium text-green-800 hover:underline dark:text-green-300"
                          >
                            {toBengaliDigits(msg.mobile)}
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                  <button
                    onClick={() => remove(msg)}
                    className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-800"
                  >
                    মুছুন
                  </button>
                </div>
                {msg.subject && (
                  <p className="mt-3 font-semibold text-slate-800 dark:text-slate-100">
                    বিষয়: {msg.subject}
                  </p>
                )}
                <p className="mt-2 whitespace-pre-wrap text-justify leading-relaxed text-slate-700 dark:text-slate-200">
                  {msg.message}
                </p>
              </article>
            ))}
          </div>
        )}
        {messages.length > 0 && (
          <PaginationControls total={messages.length} shown={paginate(messages, page, pageSize).paged.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
        )}
      </div>
    </main>
  );
}
