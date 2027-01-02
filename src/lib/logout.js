"use client";

// সব লগআউট বাটনের একটাই শক্ত পথ: Better Auth signOut ব্যর্থ হলেও
// (error object ফেরত দেয়, throw করে না) সরাসরি API দিয়ে আবার চেষ্টা,
// শিক্ষার্থীর পিন কুকি মোছা, তারপর যেভাবেই হোক /login-এ হার্ড redirect।
// আগে নেভবারের লগআউট শুধু router.refresh() করত — /login পেজে থাকলে
// কিছুই বদলাত না, মনে হতো বাটন কাজ করছে না।

import { authClient } from "@/lib/auth-client";

const ACTIVITY_KEY = "goyhatta-last-activity";
const LOGOUT_KEY = "goyhatta-auto-logout";

const withTimeout = (promise, ms = 6000) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ]);

export async function performLogout({ redirectTo = "/login?reason=logout" } = {}) {
  let ok = false;
  try {
    const res = await withTimeout(authClient.signOut());
    ok = !res?.error;
  } catch {}
  if (!ok) {
    // সরাসরি একই origin-এর API — কুকি মোছার দ্বিতীয় চেষ্টা
    try {
      const res = await withTimeout(
        fetch("/api/auth/sign-out", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
          credentials: "same-origin",
        })
      );
      ok = res.ok;
    } catch {}
  }
  try {
    await withTimeout(fetch("/api/student-pin/logout", { method: "POST" }), 4000);
  } catch {}
  try {
    localStorage.removeItem(ACTIVITY_KEY);
    // অন্য ট্যাবগুলোও লগইন পেজে যাবে (AutoLogout শোনে)
    localStorage.setItem(LOGOUT_KEY, String(Date.now()));
  } catch {}
  if (redirectTo) {
    // হার্ড redirect: সেশন ক্যাশ/মেনু অবস্থা যাই থাকুক, নতুন পেজ লোড হবে
    window.location.assign(redirectTo);
  }
  return ok;
}
