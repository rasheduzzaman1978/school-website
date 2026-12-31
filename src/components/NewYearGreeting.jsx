"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FiBookOpen, FiCalendar, FiSun } from "react-icons/fi";

const SCHOOL_LOGO =
  "https://rasheduzzaman1978.github.io/my-school-project/school_image/school-logo.png";

/*
 * নববর্ষ ২০২৭-এর শুভেচ্ছা ব্যানার।
 * ১০ জানুয়ারি ২০২৭-এর পর (Asia/Dhaka) নিজে নিজেই লুকিয়ে যাবে,
 * যাতে পুরনো শুভেচ্ছা হোম পেজে থেকে না যায়।
 */
export default function NewYearGreeting() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const todayDhaka = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date()); // YYYY-MM-DD
    setVisible(todayDhaka <= "2027-01-10");
  }, []);

  if (!visible) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pt-10 print:hidden">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-green-800 via-green-700 to-emerald-600 px-6 py-10 text-center text-white shadow-lg sm:px-10">
        {/* সাজসজ্জার হালকা বৃত্ত */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-amber-400/20 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-white/10 blur-2xl"
        />

        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={SCHOOL_LOGO}
            alt="গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ের লোগো"
            className="mx-auto h-20 w-20 rounded-full bg-white object-contain p-1 shadow-md sm:h-24 sm:w-24"
          />
          <p className="mt-4 text-sm font-semibold tracking-wide text-amber-200 sm:text-base">
            গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ের পক্ষ থেকে
          </p>
          <h2 className="mt-2 text-4xl font-extrabold leading-tight sm:text-5xl">
            শুভ নববর্ষ ২০২৭
          </h2>
          <div className="mx-auto mt-4 h-1 w-24 rounded-full bg-gradient-to-r from-amber-300 to-amber-500" />
          <p className="mx-auto mt-5 max-w-2xl leading-relaxed text-green-50 sm:text-lg">
            সকল শিক্ষার্থী, অভিভাবক ও শুভানুধ্যায়ীকে নতুন বছরের আন্তরিক
            শুভেচ্ছা। আগামী{" "}
            <strong className="text-amber-200">
              রবিবার, ৩ জানুয়ারি ২০২৭
            </strong>{" "}
            থেকে নিয়মিত পাঠদান শুরু হবে। শিক্ষার্থীদের নির্ধারিত পোশাক ও নতুন
            পাঠ্যবইসহ বিদ্যালয়ে উপস্থিত থাকার জন্য অনুরোধ করা হলো।
          </p>

          <div className="mx-auto mt-7 grid max-w-3xl gap-3 text-left sm:grid-cols-3">
            <div className="flex items-start gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
              <FiCalendar className="mt-1 shrink-0 text-xl text-amber-300" />
              <p className="text-sm leading-relaxed">
                <span className="font-bold">পাঠদান শুরু</span>
                <br />
                রবিবার, ৩ জানুয়ারি ২০২৭
              </p>
            </div>
            <div className="flex items-start gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
              <FiBookOpen className="mt-1 shrink-0 text-xl text-amber-300" />
              <p className="text-sm leading-relaxed">
                <span className="font-bold">সঙ্গে আনতে হবে</span>
                <br />
                নির্ধারিত পোশাক ও নতুন পাঠ্যবই
              </p>
            </div>
            <div className="flex items-start gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
              <FiSun className="mt-1 shrink-0 text-xl text-amber-300" />
              <p className="text-sm leading-relaxed">
                <span className="font-bold">শীতের খেয়াল</span>
                <br />
                সকালে শীত থাকতে পারে, শীতের পোশাক পরিয়ে পাঠাবেন
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/admissions/apply"
              className="rounded-full bg-amber-500 px-6 py-3 font-bold text-white shadow transition hover:bg-amber-400"
            >
              অনলাইন ভর্তি ফরম
            </Link>
            <Link
              href="/notices"
              className="rounded-full border border-white/50 bg-white/10 px-6 py-3 font-bold text-white shadow-sm transition hover:bg-white/20"
            >
              সব নোটিশ দেখুন
            </Link>
          </div>
          <p className="mt-6 text-sm text-green-100">
            — প্রধান শিক্ষক (ভারপ্রাপ্ত)
          </p>
        </div>
      </div>
    </section>
  );
}
