"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

const OLD_SITE = "https://rasheduzzaman1978.github.io/my-school-project";

// হিরো স্লাইডার: বিদ্যালয়ের সেরা ছবিগুলো (পুরনো সাইটের গ্যালারি থেকে)
const slides = [
  { src: `${OLD_SITE}/school_image/img1.1.jpg`, alt: "বিদ্যালয় প্রাঙ্গণ" },
  { src: `${OLD_SITE}/school_image/img1.jpg`, alt: "বিদ্যালয় ভবন" },
  { src: `${OLD_SITE}/school_image/img4.jpg`, alt: "শিক্ষার্থীদের কার্যক্রম" },
  { src: `${OLD_SITE}/pre-primary-image/pre-primary1.jpg`, alt: "প্রাক-প্রাথমিক শ্রেণি" },
  { src: `${OLD_SITE}/school_image/img12.jpg`, alt: "বিদ্যালয়ের অনুষ্ঠান" },
  { src: `${OLD_SITE}/school_image/img15.jpg`, alt: "শিক্ষার্থী ও শিক্ষক" },
];

export default function HeroSection() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef(null);

  const go = useCallback(
    (dir) => setIndex((i) => (i + dir + slides.length) % slides.length),
    []
  );

  useEffect(() => {
    if (paused) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }
    timerRef.current = setInterval(() => go(1), 4500);
    return () => clearInterval(timerRef.current);
  }, [paused, go]);

  return (
    <section
      className="relative w-full overflow-hidden print:hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="বিদ্যালয়ের ছবি"
    >
      <div className="relative h-[420px] sm:h-[500px] lg:h-[560px]">
        {slides.map((slide, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={slide.src}
            src={slide.src}
            alt={slide.alt}
            loading={i === 0 ? "eager" : "lazy"}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 motion-reduce:transition-none ${
              i === index ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/10" />

        <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center text-white">
          <p className="mb-3 rounded-full bg-white/15 px-4 py-1 text-sm font-semibold backdrop-blur">
            স্থাপিত: ১৯২৯ খ্রিষ্টাব্দ · উল্লাপাড়া, সিরাজগঞ্জ
          </p>
          <h1 className="max-w-6xl text-3xl font-extrabold leading-tight drop-shadow sm:text-5xl lg:whitespace-nowrap lg:text-[50px] xl:text-6xl">
            গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়
          </h1>
          <p className="mt-3 text-lg font-semibold text-amber-300 sm:text-2xl">
            সবার জন্য মানসম্মত শিক্ষা
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/admissions/apply"
              className="rounded-full bg-green-600 px-6 py-3 font-bold text-white shadow-lg transition hover:bg-green-500"
            >
              অনলাইন ভর্তি
            </Link>
            <Link
              href="/results"
              className="rounded-full bg-white px-6 py-3 font-bold text-green-800 shadow-lg transition hover:bg-green-50"
            >
              ফলাফল দেখুন
            </Link>
          </div>
        </div>

        <button
          type="button"
          aria-label="আগের ছবি"
          onClick={() => go(-1)}
          className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/40 px-3 py-2 text-xl text-white backdrop-blur transition hover:bg-black/60"
        >
          ‹
        </button>
        <button
          type="button"
          aria-label="পরের ছবি"
          onClick={() => go(1)}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/40 px-3 py-2 text-xl text-white backdrop-blur transition hover:bg-black/60"
        >
          ›
        </button>

        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
          {slides.map((slide, i) => (
            <button
              key={slide.src}
              type="button"
              aria-label={`ছবি ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-2.5 rounded-full transition-all ${
                i === index ? "w-7 bg-white" : "w-2.5 bg-white/50 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
