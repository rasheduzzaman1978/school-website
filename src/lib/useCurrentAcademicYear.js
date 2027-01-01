"use client";

import { useEffect, useState } from "react";
import { DEFAULT_ACADEMIC_YEAR } from "@/lib/academic-year-default";

// Admin-এর সেট করা বর্তমান শিক্ষাবর্ষ (ডিফল্ট ২০২৬)।
// লোড হওয়ার আগ পর্যন্ত ২০২৬ দেখাবে, ক্যালেন্ডারের বছর নয়।
export function useCurrentAcademicYear() {
  const [year, setYear] = useState(DEFAULT_ACADEMIC_YEAR);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/academic-year", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const y = Number(d?.year);
        if (!cancelled && Number.isInteger(y) && y >= 2000 && y <= 2100) {
          setYear(y);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return year;
}
