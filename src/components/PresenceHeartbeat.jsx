"use client";

import { useEffect } from "react";

// লগইন থাকলে প্রতি ৩০ সেকেন্ডে উপস্থিতি জানায় (Admin দেখতে পাবেন কে অনলাইনে)
export default function PresenceHeartbeat() {
  useEffect(() => {
    let stopped = false;
    const ping = () => {
      if (document.visibilityState === "hidden") return;
      fetch("/api/presence", { method: "POST", cache: "no-store" }).catch(() => {});
    };
    ping();
    const timer = setInterval(() => {
      if (!stopped) ping();
    }, 30000);
    const onVisible = () => {
      if (document.visibilityState === "visible") ping();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return null;
}
