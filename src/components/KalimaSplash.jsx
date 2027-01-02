"use client";

// হোম পেজ প্রথম খুললে পূর্ণ পর্দায় কালিমা (প্রধান শিক্ষকের নির্দেশনা)।
// দিনে একবারই দেখায় (localStorage-এ Asia/Dhaka তারিখ), ৩.৫ সেকেন্ড পর
// নিজে থেকে সরে যায়; ছুঁয়ে/ক্লিক/কীবোর্ডে সঙ্গে সঙ্গে এগোনো যায়।
// শুধু হোম পেজে বসানো, তাই deep link, লগইন বা প্রিন্টে বাধা দেয় না।

import { useCallback, useEffect, useRef, useState } from "react";
import { KALIMA_IMAGE } from "@/lib/kalimaImage";

const STORAGE_KEY = "goyhatta-kalima-splash-date";
const SHOW_MS = 3500;
const FADE_MS = 600;

function dhakaToday() {
  try {
    // en-CA gives YYYY-MM-DD
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export default function KalimaSplash() {
  // phase: "hidden" | "showing" | "leaving"
  const [phase, setPhase] = useState("hidden");
  const [visible, setVisible] = useState(false);
  const timersRef = useRef([]);
  const reducedMotionRef = useRef(false);

  const dismiss = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    if (reducedMotionRef.current) {
      setPhase("hidden");
      setVisible(false);
      return;
    }
    setPhase((p) => (p === "showing" ? "leaving" : p));
    setVisible(false);
    timersRef.current.push(
      setTimeout(() => setPhase("hidden"), FADE_MS)
    );
  }, []);

  useEffect(() => {
    let seenToday = false;
    try {
      seenToday = localStorage.getItem(STORAGE_KEY) === dhakaToday();
    } catch {
      // localStorage unavailable (private mode etc.) — show once this load
    }
    if (seenToday) return;

    reducedMotionRef.current =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    try {
      localStorage.setItem(STORAGE_KEY, dhakaToday());
    } catch {}

    setPhase("showing");
    // next frame so the fade-in transition runs
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setVisible(true))
    );
    timersRef.current.push(setTimeout(dismiss, SHOW_MS));

    const onKey = () => dismiss();
    window.addEventListener("keydown", onKey);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      cancelAnimationFrame(raf);
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [dismiss]);

  // restore scroll once fully hidden
  useEffect(() => {
    if (phase === "hidden") document.body.style.overflow = "";
  }, [phase]);

  if (phase === "hidden") return null;

  const fade = reducedMotionRef.current
    ? "none"
    : `opacity ${FADE_MS}ms ease`;

  return (
    <div
      role="dialog"
      aria-label="কালিমা — লা ইলাহা ইল্লাল্লাহু মুহাম্মাদুর রাসূলুল্লাহ"
      onClick={dismiss}
      className="fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center bg-[#720d15] print:hidden"
      style={{ opacity: visible ? 1 : 0, transition: fade }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={KALIMA_IMAGE}
        alt="লা ইলাহা ইল্লাল্লাহু মুহাম্মাদুর রাসূলুল্লাহ (ﷺ) — কালিমা"
        className="h-full w-full object-contain"
        draggable={false}
      />
      <p className="pointer-events-none absolute bottom-5 left-0 right-0 text-center text-sm font-medium text-amber-200/90 motion-safe:animate-pulse">
        প্রবেশ করতে ছুঁয়ে দিন
      </p>
    </div>
  );
}
