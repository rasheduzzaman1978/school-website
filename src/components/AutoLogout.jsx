"use client";

// ৩০ মিনিট নিষ্ক্রিয় থাকলে অটোমেটিক লগআউট (শিক্ষক/Admin/শিক্ষার্থী সবার জন্য)।
// ২৮ মিনিটে সতর্কবার্তা আসে; "লগইন থাকুন" চাপলে সময় আবার শুরু হয়।
// সব ট্যাব একই হিসাব মানে (localStorage), এক ট্যাবে কাজ করলে অন্য ট্যাবেও
// সময় বাড়ে, আর লগআউট হলে সব ট্যাবই লগইন পেজে যায়।

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const IDLE_LIMIT_MS = 30 * 60 * 1000;
const WARNING_AT_MS = 28 * 60 * 1000;
const ACTIVITY_KEY = "goyhatta-last-activity";
const LOGOUT_KEY = "goyhatta-auto-logout";
const AUTH_PREFIXES = ["/login", "/signup", "/forgot-password", "/reset-password"];
const ACTIVITY_EVENTS = ["mousedown", "mousemove", "keydown", "touchstart", "scroll", "wheel", "click"];

const toBn = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);

export default function AutoLogout() {
  const pathname = usePathname();
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);
  const [warning, setWarning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(120);
  const lastActivityRef = useRef(Date.now());
  const lastWriteRef = useRef(0);
  const warningRef = useRef(false);
  const loggingOutRef = useRef(false);

  const onAuthPage = AUTH_PREFIXES.some(
    (p) => pathname === p || (pathname || "").startsWith(p + "/")
  );

  // লগইন আছে কি না (শিক্ষক/Admin সেশন অথবা শিক্ষার্থীর পিন কুকি)
  useEffect(() => {
    let cancelled = false;
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled) setLoggedIn(!!d?.role);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    warningRef.current = warning;
  }, [warning]);

  useEffect(() => {
    // আগের সেশনের শেষ কাজের সময় থাকলে সেখান থেকেই হিসাব;
    // না থাকলে এখন থেকে শুরু। লগইন পেজেও কাজের সময় লেখা হয়,
    // যাতে নতুন লগইনের পরপরই পুরনো সময় ধরে লগআউট না হয়।
    const stored = Number(localStorage.getItem(ACTIVITY_KEY) || 0);
    lastActivityRef.current = stored > 0 ? stored : Date.now();
    if (!stored) localStorage.setItem(ACTIVITY_KEY, String(lastActivityRef.current));

    const recordActivity = () => {
      // সতর্কবার্তা দেখা গেলে শুধু "লগইন থাকুন" বাটনেই সময় বাড়বে
      if (warningRef.current || loggingOutRef.current) return;
      const now = Date.now();
      lastActivityRef.current = now;
      if (now - lastWriteRef.current > 5000) {
        lastWriteRef.current = now;
        try {
          localStorage.setItem(ACTIVITY_KEY, String(now));
        } catch {}
      }
    };

    const onStorage = (e) => {
      if (e.key === ACTIVITY_KEY && e.newValue) {
        const t = Number(e.newValue);
        if (t > lastActivityRef.current) {
          lastActivityRef.current = t;
          if (warningRef.current) setWarning(false);
        }
      }
      if (e.key === LOGOUT_KEY && e.newValue && !loggingOutRef.current) {
        // অন্য ট্যাবে লগআউট হয়েছে — এই ট্যাবও লগইন পেজে যাবে
        loggingOutRef.current = true;
        router.replace("/login?reason=idle");
        router.refresh();
      }
    };

    ACTIVITY_EVENTS.forEach((ev) =>
      window.addEventListener(ev, recordActivity, { passive: true, capture: true })
    );
    window.addEventListener("storage", onStorage);
    return () => {
      ACTIVITY_EVENTS.forEach((ev) =>
        window.removeEventListener(ev, recordActivity, { capture: true })
      );
      window.removeEventListener("storage", onStorage);
    };
  }, [router]);

  useEffect(() => {
    if (!loggedIn || onAuthPage) return;

    const doLogout = async () => {
      if (loggingOutRef.current) return;
      loggingOutRef.current = true;
      try {
        localStorage.setItem(LOGOUT_KEY, String(Date.now()));
      } catch {}
      try {
        await authClient.signOut();
      } catch {}
      await fetch("/api/student-pin/logout", { method: "POST" }).catch(() => {});
      setWarning(false);
      setLoggedIn(false);
      router.replace("/login?reason=idle");
      router.refresh();
    };

    const check = () => {
      if (loggingOutRef.current) return;
      // অন্য ট্যাবের হালনাগাদ সময়ও ধরা হবে
      const stored = Number(localStorage.getItem(ACTIVITY_KEY) || 0);
      if (stored > lastActivityRef.current) lastActivityRef.current = stored;
      const idleFor = Date.now() - lastActivityRef.current;
      if (idleFor >= IDLE_LIMIT_MS) {
        doLogout();
      } else if (idleFor >= WARNING_AT_MS) {
        setWarning(true);
        setSecondsLeft(Math.max(0, Math.ceil((IDLE_LIMIT_MS - idleFor) / 1000)));
      } else if (warningRef.current) {
        setWarning(false);
      }
    };

    check();
    const timer = setInterval(check, 1000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [loggedIn, onAuthPage, router]);

  const stayLoggedIn = () => {
    const now = Date.now();
    lastActivityRef.current = now;
    lastWriteRef.current = now;
    try {
      localStorage.setItem(ACTIVITY_KEY, String(now));
    } catch {}
    setWarning(false);
  };

  if (!warning || !loggedIn || onAuthPage) return null;

  const mm = Math.floor(secondsLeft / 60);
  const ss = secondsLeft % 60;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-4 print:hidden"
      role="alertdialog"
      aria-modal="true"
      aria-label="অটোমেটিক লগআউটের সতর্কবার্তা"
    >
      <div className="w-full max-w-sm rounded-3xl border-t-8 border-amber-400 bg-white p-6 text-center shadow-2xl dark:bg-slate-900">
        <div className="text-5xl" aria-hidden="true">⏰</div>
        <h2 className="mt-3 text-xl font-extrabold text-gray-900 dark:text-white">
          আপনি কি এখনো আছেন?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-zinc-300">
          অনেকক্ষণ কোনো কাজ হয়নি। নিরাপত্তার জন্য{" "}
          <span className="font-bold text-red-600">
            {toBn(mm)}:{toBn(String(ss).padStart(2, "0"))}
          </span>{" "}
          মিনিটের মধ্যে অটোমেটিক লগআউট হয়ে যাবে।
        </p>
        <button
          type="button"
          onClick={stayLoggedIn}
          className="mt-5 w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3 font-bold text-white shadow transition hover:opacity-90"
        >
          লগইন থাকুন
        </button>
      </div>
    </div>
  );
}
