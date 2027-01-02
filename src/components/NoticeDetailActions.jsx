"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiArrowLeft, FiCheck, FiX } from "react-icons/fi";

// বিস্তারিত খুললেই লগইন ব্যবহারকারীর জন্য "পড়া হয়েছে" চিহ্নিত হয়;
// চাইলে নোটিশটি নিজের তালিকা থেকে কেটেও দিতে পারবেন।
export default function NoticeDetailActions({ noticeId }) {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/notices/state", { cache: "no-store" });
        const data = await res.json();
        if (!alive || !data.loggedIn) return;
        setLoggedIn(true);
        setDismissed((data.dismissedIds || []).includes(noticeId));
        fetch("/api/notices/state", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ noticeId, action: "read" }),
        }).catch(() => {});
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, [noticeId]);

  const toggleDismiss = async () => {
    const action = dismissed ? "restore" : "dismiss";
    setDismissed(!dismissed);
    await fetch("/api/notices/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ noticeId, action }),
    }).catch(() => {});
    if (!dismissed) router.push("/notices");
  };

  return (
    <div className="mt-8 flex flex-wrap items-center gap-3 print:hidden">
      <Link
        href="/notices"
        className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 font-medium text-white transition hover:bg-emerald-800"
      >
        <FiArrowLeft size={16} /> সব নোটিশ
      </Link>
      {loggedIn && (
        <>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-medium text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
            <FiCheck size={14} /> পড়া হয়েছে
          </span>
          <button
            type="button"
            onClick={toggleDismiss}
            className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-4 py-2 font-medium text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-900/30"
          >
            <FiX size={16} />
            {dismissed ? "তালিকায় ফিরিয়ে আনুন" : "কেটে দিন"}
          </button>
        </>
      )}
    </div>
  );
}
