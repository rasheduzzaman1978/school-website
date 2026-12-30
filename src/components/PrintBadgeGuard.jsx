"use client";

import { useEffect } from "react";

// Netlify-র "Powered by Netlify" ব্যাজ runtime-এ বসে, তাই CSS selector-এ
// ধরা পড়ে না। প্রিন্টের ঠিক আগে লেখাটি খুঁজে ওই উপাদানটি লুকিয়ে দেওয়া হয়।
export default function PrintBadgeGuard() {
  useEffect(() => {
    const hideBadge = () => {
      const candidates = document.querySelectorAll("body *");
      candidates.forEach((el) => {
        if (!el.textContent || !el.textContent.includes("Powered by Netlify")) return;
        // সবচেয়ে ছোট উপাদানটি নিন যার ভেতরে লেখাটি আছে
        const hasSmaller = Array.from(el.children).some(
          (child) => child.textContent && child.textContent.includes("Powered by Netlify")
        );
        if (hasSmaller) return;
        // fixed/absolute পূর্বপুরুষ বা body-র সরাসরি সন্তান পর্যন্ত উঠুন
        let target = el;
        while (target.parentElement && target.parentElement !== document.body) {
          const pos = window.getComputedStyle(target).position;
          if (pos === "fixed" || pos === "absolute") break;
          target = target.parentElement;
        }
        target.classList.add("print-badge-hidden");
        target.dataset.printBadgeHidden = "true";
      });
    };
    const restore = () => {
      document
        .querySelectorAll('[data-print-badge-hidden="true"]')
        .forEach((el) => {
          el.classList.remove("print-badge-hidden");
          delete el.dataset.printBadgeHidden;
        });
    };
    window.addEventListener("beforeprint", hideBadge);
    window.addEventListener("afterprint", restore);
    return () => {
      window.removeEventListener("beforeprint", hideBadge);
      window.removeEventListener("afterprint", restore);
    };
  }, []);
  return null;
}
