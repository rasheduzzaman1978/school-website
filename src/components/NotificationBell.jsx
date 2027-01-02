"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FaBell, FaTimes } from "react-icons/fa";
import { toBengaliDigits } from "@/lib/studentId";
import { formatAuditDateTime } from "@/lib/audit";

const ICONS = {
  result: "📊",
  "student-info": "🎓",
  leave: "📝",
  "teacher-profile": "👨‍🏫",
  notice: "📢",
  admission: "🧾",
  feedback: "💬",
};

// নেভিগেশন বারে ব্যবহারকারীর বাম পাশে ঘণ্টা: অপঠিত সংখ্যা ও তালিকা।
export default function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const boxRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.notifications || []);
      setUnread(data.unreadCount || 0);
      setLoaded(true);
    } catch {}
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 60000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const openItem = async (item) => {
    setOpen(false);
    if (!item.read) {
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
      );
      setUnread((u) => Math.max(0, u - 1));
      fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      }).catch(() => {});
    }
    router.push(item.href || "/");
  };

  // কেটে দেওয়া: নিজের তালিকা থেকে সরিয়ে দেওয়া
  const dismissItem = (e, item) => {
    e.stopPropagation();
    setItems((prev) => prev.filter((n) => n.id !== item.id));
    if (!item.read) setUnread((u) => Math.max(0, u - 1));
    fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, action: "dismiss" }),
    }).catch(() => {});
  };

  const markAllRead = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnread(0);
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "read-all" }),
    }).catch(() => {});
  };

  if (!loaded) return null;

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        aria-label={
          unread
            ? `নোটিফিকেশন, ${toBengaliDigits(unread)}টি অপঠিত`
            : "নোটিফিকেশন"
        }
        onClick={() => {
          setOpen((o) => !o);
          if (!open) load();
        }}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-emerald-800 transition hover:bg-emerald-50 dark:text-emerald-200 dark:hover:bg-emerald-900/40"
      >
        <FaBell size={19} className={unread > 0 ? "bell-swinging" : ""} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-none text-white">
            {toBengaliDigits(unread > 99 ? "৯৯+" : unread)}
          </span>
        )}
      </button>

      {open && (
        // ছোট স্ক্রিনে ঘণ্টা পর্দার ডান প্রান্তে থাকে না (পাশে ছবি ও মেনু বাটন),
        // তাই তালিকা পর্দার দুই পাশে মার্জিন রেখে বসে—বামে কেটে যাবে না।
        // বড় স্ক্রিনে আগের মতোই ঘণ্টার নিচে ডানদিকে খোলে।
        <div className="fixed inset-x-3 top-[4.25rem] z-50 w-auto overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-xl dark:border-emerald-900 dark:bg-slate-900 print:hidden sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[360px]">
          <div className="flex items-center justify-between border-b border-emerald-50 px-4 py-3 dark:border-emerald-900/60">
            <p className="font-bold text-emerald-900 dark:text-emerald-100">
              নোটিফিকেশন
              {unread > 0 && (
                <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">
                  {toBengaliDigits(unread)}টি নতুন
                </span>
              )}
            </p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
              >
                সব পড়া হয়েছে
              </button>
            )}
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500">
                কোনো নোটিফিকেশন নেই।
              </p>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className={`relative border-b border-slate-50 dark:border-slate-800 ${
                    item.read ? "opacity-70" : "bg-emerald-50/50 dark:bg-emerald-900/20"
                  }`}
                >
                <button
                  type="button"
                  aria-label="নোটিফিকেশন কেটে দিন"
                  title="কেটে দিন"
                  onClick={(e) => dismissItem(e, item)}
                  className="absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/40"
                >
                  <FaTimes size={11} />
                </button>
                <button
                  type="button"
                  onClick={() => openItem(item)}
                  className="flex w-full items-start gap-3 px-4 py-3 pr-9 text-left transition hover:bg-emerald-50/70 dark:hover:bg-emerald-900/30"
                >
                  <span className="mt-0.5 text-lg leading-none">
                    {ICONS[item.type] || "🔔"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {item.title}
                      {!item.read && (
                        <span className="ml-2 inline-block h-2 w-2 rounded-full bg-red-500 align-middle" />
                      )}
                    </span>
                    {item.body && (
                      <span className="mt-0.5 block truncate text-xs text-slate-600 dark:text-slate-300">
                        {item.body}
                      </span>
                    )}
                    <span className="mt-1 block text-[11px] text-slate-400">
                      {formatAuditDateTime(item.createdAt)}
                    </span>
                  </span>
                </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
