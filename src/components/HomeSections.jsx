"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  FiAward,
  FiBell,
  FiBookOpen,
  FiCalendar,
  FiCamera,
  FiEdit3,
  FiFileText,
  FiMessageCircle,
  FiPhone,
  FiUsers,
} from "react-icons/fi";
import { teachers } from "@/data/teachers";

const OLD_SITE = "https://rasheduzzaman1978.github.io/my-school-project";
const bn = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);

/* ---------- স্ক্রল রিভিল অ্যানিমেশন ---------- */
function Reveal({ children, className = "" }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 motion-reduce:transition-none ${
        visible ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

/* ---------- সংখ্যা গণনা অ্যানিমেশন ---------- */
function Counter({ value, suffix = "" }) {
  const ref = useRef(null);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value);
      return undefined;
    }
    let raf;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const duration = 1600;
        const tick = (now) => {
          const progress = Math.min((now - start) / duration, 1);
          setDisplay(Math.round(value * (1 - Math.pow(1 - progress, 3))));
          if (progress < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);

  return (
    <span ref={ref}>
      {bn(display)}
      {suffix}
    </span>
  );
}

function SectionTitle({ children, sub }) {
  return (
    <div className="mb-8 text-center">
      <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 sm:text-3xl">
        {children}
      </h2>
      {sub ? (
        <p className="mt-2 text-slate-500 dark:text-slate-400">{sub}</p>
      ) : null}
      <div className="mx-auto mt-3 h-1 w-20 rounded-full bg-gradient-to-r from-green-500 to-amber-400" />
    </div>
  );
}

/* ---------- দ্রুত সেবা ---------- */
const services = [
  { href: "/results", label: "ফলাফল দেখুন", icon: FiAward, color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
  { href: "/admissions/apply", label: "অনলাইন ভর্তি", icon: FiEdit3, color: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" },
  { href: "/students", label: "শিক্ষার্থী সংখ্যা", icon: FiUsers, color: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
  { href: "/notices", label: "নোটিশ", icon: FiBell, color: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300" },
  { href: "/gallery", label: "গ্যালারি", icon: FiCamera, color: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300" },
  { href: "/contact", label: "যোগাযোগ", icon: FiPhone, color: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300" },
  { href: "/advice", label: "পরামর্শ বাক্স", icon: FiMessageCircle, color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300" },
];

/* ---------- সর্বশেষ নোটিশ (নোটিশ পেজের ডাটা থেকে সর্বশেষ ৩টি) ---------- */
const latestNotices = [
  {
    title: "তৃতীয় প্রান্তিক (বার্ষিক) মূল্যায়ন ২০২৬ এর ফলাফল প্রকাশ ও নতুন পাঠ্যবই বিতরণ",
    category: "পরীক্ষা",
    date: "২২ ডিসেম্বর ২০২৬",
    content:
      "আগামী ২৪ ডিসেম্বর ২০২৬, বৃহস্পতিবার, সকাল ১০:০০ ঘটিকায় তৃতীয় প্রান্তিক মূল্যায়নের ফলাফল প্রকাশ ও ২০২৭ শিক্ষাবর্ষের নতুন পাঠ্যবই বিতরণ করা হবে।",
  },
  {
    title: "২০২৭ শিক্ষাবর্ষের শ্রেণি কার্যক্রম শুরু সংক্রান্ত নির্দেশনা",
    category: "সাধারণ",
    date: "২০ ডিসেম্বর ২০২৬",
    content:
      "আগামী ৩ জানুয়ারি ২০২৭ থেকে নতুন শিক্ষাবর্ষের নিয়মিত পাঠদান শুরু হবে। নির্ধারিত পোশাক ও পাঠ্যবইসহ উপস্থিত থাকার জন্য অনুরোধ করা হলো।",
  },
  {
    title: "২০২৭ শিক্ষাবর্ষে ৪+, ৫+ এবং ১ম–৫ম শ্রেণিতে ভর্তি সংক্রান্ত বিজ্ঞপ্তি",
    category: "ভর্তি",
    date: "১৮ ডিসেম্বর ২০২৬",
    content:
      "২০২৭ শিক্ষাবর্ষে ৪+, ৫+ এবং ১ম থেকে ৫ম শ্রেণিতে ভর্তি কার্যক্রম চলছে। প্রয়োজনীয় কাগজপত্রসহ বিদ্যালয় অফিসে যোগাযোগ করুন।",
  },
];

const galleryThumbs = [
  "school_image/img6.jpg",
  "school_image/img7.jpg",
  "school_image/img13.jpg",
  "school_image/img16.jpg",
  "school_image/img18.jpg",
  "school_image/img22.jpg",
  "pre-primary-image/pre-primary2.jpg",
  "school_image/img27.jpg",
];

export default function HomeSections() {
  const [studentCount, setStudentCount] = useState(504);
  useEffect(() => {
    fetch("https://goyhatta-gps-server.onrender.com/student-info")
      .then((r) => (r.ok ? r.json() : null))
      .then((students) => {
        if (!Array.isArray(students) || students.length === 0) return;
        const active = students.filter(
          (s) =>
            !s.status || ["active", "promoted", "repeat"].includes(s.status)
        );
        if (active.length === 0) return;
        const year = Math.max(
          ...active.map((s) => Number(s.academicYear || 0))
        );
        setStudentCount(
          active.filter((s) => Number(s.academicYear || 0) === year).length
        );
      })
      .catch(() => {});
  }, []);
  const teacherCount = teachers.filter((t) => t.name !== "শূন্যপদ").length;
  const headTeacher =
    teachers.find((t) => t.slug === "rashed") || teachers[1];
  const yearsOfService = new Date().getFullYear() - 1929;

  const stats = [
    { value: studentCount, label: "মোট শিক্ষার্থী", icon: FiUsers },
    { value: teacherCount, label: "শিক্ষক", icon: FiBookOpen },
    { value: 1929, label: "প্রতিষ্ঠিত (খ্রিষ্টাব্দ)", icon: FiCalendar },
    { value: yearsOfService, label: "বছরের ঐতিহ্য", icon: FiAward },
  ];

  return (
    <div className="print:hidden">
      {/* দ্রুত সেবা */}
      <section className="mx-auto max-w-7xl px-4 py-10">
        <Reveal>
          <div className="grid grid-cols-3 gap-3 sm:gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {services.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="group flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white px-2 py-5 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:border-slate-700 dark:bg-slate-900"
              >
                <span className={`rounded-full p-3 text-2xl ${s.color}`}>
                  <s.icon />
                </span>
                <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  {s.label}
                </span>
              </Link>
            ))}
          </div>
        </Reveal>
      </section>

      {/* সংখ্যায় বিদ্যালয় */}
      <section className="bg-gradient-to-r from-green-700 via-green-600 to-emerald-600 py-12 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <Reveal>
            <h2 className="mb-8 text-center text-2xl font-extrabold sm:text-3xl">
              সংখ্যায় বিদ্যালয়
            </h2>
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className="text-center">
                  <stat.icon className="mx-auto mb-2 text-3xl text-amber-300" />
                  <div className="text-4xl font-extrabold sm:text-5xl">
                    <Counter value={stat.value} />
                  </div>
                  <div className="mt-1 font-semibold text-green-50">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* প্রধান শিক্ষকের বাণী */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <Reveal>
          <SectionTitle>প্রধান শিক্ষকের বাণী</SectionTitle>
          <div className="mx-auto grid max-w-4xl items-center gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-10 md:grid-cols-[220px_1fr]">
            <div className="mx-auto text-center">
              <Image
                src={headTeacher.image}
                alt={headTeacher.name}
                width={220}
                height={260}
                className="mx-auto h-56 w-48 rounded-2xl object-cover shadow-md"
              />
              <p className="mt-3 font-extrabold text-slate-800 dark:text-slate-100">
                {headTeacher.name}
              </p>
              <p className="text-sm font-semibold text-green-700 dark:text-green-400">
                {headTeacher.designation}
              </p>
            </div>
            {/* বাণীর লেখা প্রয়োজনে এখানে সম্পাদনা করুন */}
            <div className="text-slate-600 dark:text-slate-300">
              <p className="mb-4 text-4xl leading-none text-green-500">“</p>
              <p className="text-justify leading-relaxed">
                প্রিয় শিক্ষার্থী, অভিভাবক ও শুভানুধ্যায়ী—আমাদের বিদ্যালয়ে
                আপনাদের স্বাগতম। প্রতিটি শিশুর মাঝে লুকিয়ে আছে অসীম
                সম্ভাবনা; যত্ন, শৃঙ্খলা ও আনন্দময় পরিবেশে সেই সম্ভাবনাকে
                বিকশিত করাই আমাদের লক্ষ্য। শিক্ষক, অভিভাবক ও সমাজের
                সম্মিলিত প্রচেষ্টায় আমরা গড়ে তুলতে চাই জ্ঞানী, নৈতিক ও
                মানবিক প্রজন্ম।
              </p>
              <p className="mt-4 text-justify leading-relaxed">
                আপনাদের সন্তানের শিক্ষাজীবনের এই যাত্রায় পাশে থাকতে পেরে
                আমরা গর্বিত। সবার সহযোগিতা ও দোয়া কামনা করি।
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* সর্বশেষ নোটিশ + গুরুত্বপূর্ণ লিংক */}
      <section className="bg-slate-100 py-14 dark:bg-zinc-900">
        <div className="mx-auto max-w-7xl px-4">
          <Reveal>
            <SectionTitle sub="বিদ্যালয়ের সর্বশেষ ঘোষণা ও বিজ্ঞপ্তি">
              সর্বশেষ নোটিশ
            </SectionTitle>
            <div className="grid gap-6 md:grid-cols-3">
              {latestNotices.map((notice) => (
                <article
                  key={notice.title}
                  className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:border-slate-700 dark:bg-slate-900"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700 dark:bg-green-900/40 dark:text-green-300">
                      {notice.category}
                    </span>
                    <span className="flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <FiCalendar /> {notice.date}
                    </span>
                  </div>
                  <h3 className="mb-2 font-extrabold leading-snug text-slate-800 dark:text-slate-100">
                    {notice.title}
                  </h3>
                  <p className="flex-1 text-justify text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {notice.content}
                  </p>
                  <Link
                    href="/notices"
                    className="mt-4 font-bold text-green-700 hover:underline dark:text-green-400"
                  >
                    বিস্তারিত পড়ুন →
                  </Link>
                </article>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/notices"
                className="rounded-full bg-green-600 px-6 py-3 font-bold text-white shadow transition hover:bg-green-500"
              >
                সব নোটিশ দেখুন
              </Link>
              <Link
                href="/holidays"
                className="rounded-full border border-slate-300 bg-white px-6 py-3 font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
              >
                ছুটির তালিকা
              </Link>
              <Link
                href="/exam-routine"
                className="rounded-full border border-slate-300 bg-white px-6 py-3 font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
              >
                পরীক্ষার রুটিন
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* কৃতি শিক্ষার্থী */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <Reveal>
          <SectionTitle sub="আমাদের গর্ব, আমাদের অনুপ্রেরণা">
            কৃতি শিক্ষার্থী
          </SectionTitle>
          <div className="mx-auto grid max-w-4xl items-center gap-8 rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-6 shadow-sm dark:border-amber-900/50 dark:from-amber-950/30 dark:to-slate-900 sm:p-10 md:grid-cols-[260px_1fr]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${OLD_SITE}/ex-five-student-teachers/Hoimonti-Evana.jpg`}
              alt="কৃতি শিক্ষার্থী হৈমন্তী ইভানা"
              loading="lazy"
              className="mx-auto h-64 w-full max-w-[260px] rounded-2xl object-cover shadow-md"
            />
            <div>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                মেডিকেল কলেজে ভর্তি ২০২৫
              </span>
              <h3 className="mt-3 text-2xl font-extrabold text-slate-800 dark:text-slate-100">
                হৈমন্তী ইভানা
              </h3>
              <p className="mt-2 text-justify leading-relaxed text-slate-600 dark:text-slate-300">
                ২০২৫ সালের মেডিকেল কলেজে ভর্তি পরীক্ষার ফলাফলের ভিত্তিতে
                নির্বাচিত আমাদের বিদ্যালয়ের কৃতি শিক্ষার্থী। তার এই সাফল্য
                বর্তমান শিক্ষার্থীদের জন্য অনুপ্রেরণা।
              </p>
              <Link
                href="/scholarship"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber-500 px-6 py-3 font-bold text-white shadow transition hover:bg-amber-400"
              >
                <FiFileText /> বৃত্তিপ্রাপ্তদের তালিকা দেখুন
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* গ্যালারির ঝলক + ভিডিও */}
      <section className="bg-slate-100 py-14 dark:bg-zinc-900">
        <div className="mx-auto max-w-7xl px-4">
          <Reveal>
            <SectionTitle sub="বিদ্যালয় জীবনের কিছু মুহূর্ত">
              ছবি গ্যালারি
            </SectionTitle>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              {galleryThumbs.map((src) => (
                <Link
                  key={src}
                  href="/gallery"
                  className="group overflow-hidden rounded-2xl shadow-sm"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`${OLD_SITE}/${src}`}
                    alt="বিদ্যালয়ের ছবি"
                    loading="lazy"
                    className="h-36 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-44"
                  />
                </Link>
              ))}
            </div>
            <div className="mt-10 grid items-center gap-8 lg:grid-cols-2">
              <div className="overflow-hidden rounded-3xl shadow-md">
                {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
                <video
                  controls
                  preload="none"
                  src={`${OLD_SITE}/video/school-campus-video.mp4`}
                  className="aspect-video w-full bg-black"
                >
                  আপনার ব্রাউজার ভিডিও প্লেব্যাক সমর্থন করে না।
                </video>
              </div>
              <div className="text-center lg:text-left">
                <h3 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
                  বিদ্যালয় ক্যাম্পাস ভিডিও
                </h3>
                <p className="mt-2 text-justify leading-relaxed text-slate-600 dark:text-slate-300">
                  আমাদের বিদ্যালয় প্রাঙ্গণ ও শ্রেণিকক্ষের ঝলক দেখুন ভিডিওতে।
                  আরও ভিডিও দেখতে ভিডিও গ্যালারিতে যান।
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3 lg:justify-start">
                  <Link
                    href="/videos"
                    className="rounded-full bg-green-600 px-6 py-3 font-bold text-white shadow transition hover:bg-green-500"
                  >
                    সব ভিডিও দেখুন
                  </Link>
                  <Link
                    href="/gallery"
                    className="rounded-full border border-slate-300 bg-white px-6 py-3 font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                  >
                    পুরো গ্যালারি
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
