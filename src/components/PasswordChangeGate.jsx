"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

// অস্থায়ী/কমন পাসওয়ার্ড দিয়ে লগইন করা থাকলে নিজের নতুন পাসওয়ার্ড
// না বসানো পর্যন্ত সাইটের অন্য কোনো পেজে যাওয়া যাবে না।
// শুধু পাসওয়ার্ড বদলের পেজ (ও পাসওয়ার্ড উদ্ধারের পেজ) খোলা থাকবে।
const ALLOWED_PATHS = ["/change-password", "/forgot-password", "/reset-password"];

export default function PasswordChangeGate() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!pathname || ALLOWED_PATHS.includes(pathname)) return;
    let cancelled = false;
    (async () => {
      const me = await fetch("/api/me", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
      if (!cancelled && me?.mustChangePassword) {
        router.replace("/change-password");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  return null;
}
