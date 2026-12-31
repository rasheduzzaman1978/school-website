"use client";

import { useState } from "react";
import GalleryLightbox from "@/components/GalleryLightbox";

const OLD_SITE = "https://rasheduzzaman1978.github.io/my-school-project";

const albums = [
  {
    id: "school",
    title: "বিদ্যালয় গ্যালারি",
    images: [
      "school_image/img1.1.jpg", "school_image/img1.jpg", "school_image/img4.jpg",
      "school_image/img6.jpg", "school_image/img7.jpg", "school_image/img12.jpg",
      "school_image/img13.jpg", "school_image/img15.jpg", "school_image/img16.jpg",
      "school_image/img17.jpg", "school_image/img18.jpg", "school_image/img19.jpg",
      "school_image/img22.jpg", "school_image/img23.jpg", "school_image/img27.jpg",
      "school_image/img28.jpg", "school_image/img30.jpg", "school_image/img31.jpg",
      "school_image/img32.jpg", "school_image/img34.jpg",
    ],
  },
  {
    id: "occasions",
    title: "বিভিন্ন অনুষ্ঠান",
    images: [
      "school_image/teo-teachers.jpg", "school_image/t1.jpg", "school_image/t2.jpg",
      "school_image/ex-teachers.jpg", "school_image/ex-teacher.jpg",
    ],
  },
  {
    id: "pre-primary",
    title: "প্রাক-প্রাথমিক",
    images: [
      "pre-primary-image/pre-primary1.jpg", "pre-primary-image/pre-primary2.jpg",
      "pre-primary-image/pre-primary3.jpg", "pre-primary-image/pre-primary4.jpg",
      "pre-primary-image/pre-primary7.jpg", "pre-primary-image/pre-primary5.jpg",
      "pre-primary-image/pre-primary6.jpg",
    ],
  },
  {
    id: "farewell",
    title: "পঞ্চম শ্রেণির বিদায়",
    images: [
      "ex-five-student-teachers/1.jpg", "ex-five-student-teachers/2.jpg",
      "ex-five-student-teachers/3.jpg", "ex-five-student-teachers/4.jpg",
      "ex-five-student-teachers/5.jpg", "ex-five-student-teachers/6.jpg",
      "ex-five-student-teachers/7.jpg", "ex-five-student-teachers/8.jpg",
      "ex-five-student-teachers/9.jpg", "ex-five-student-teachers/10.jpg",
      "ex-five-student-teachers/11.jpg", "ex-five-student-teachers/12.jpg",
      "ex-five-student-teachers/ex-student5.jpg",
      "ex-five-student-teachers/ex-student6.jpg",
      "ex-five-student-teachers/ex-student7.jpg",
      "ex-five-student-teachers/ex-student8.jpg",
      "ex-five-student-teachers/ex-students3.jpg",
      "ex-five-student-teachers/ex-students.jpg",
      "ex-five-student-teachers/ex-students8.jpg",
    ],
  },
  {
    id: "meritorious",
    title: "কৃতি শিক্ষার্থী",
    caption:
      "২০২৫ সালের মেডিকেল কলেজে ভর্তি পরীক্ষার ফলাফলের ভিত্তিতে নির্বাচিত কৃতি শিক্ষার্থী হৈমন্তী ইভানার (টিক চিহ্নিত) ছবি",
    images: ["ex-five-student-teachers/Hoimonti-Evana.jpg"],
  },
];

const bn = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);

export default function GalleryAlbums() {
  const [active, setActive] = useState(albums[0].id);
  const [lightbox, setLightbox] = useState(null);
  const [visibleCount, setVisibleCount] = useState(6);
  const album = albums.find((a) => a.id === active) || albums[0];

  return (
    <div>
      <div className="mb-8 flex flex-wrap justify-center gap-2">
        {albums.map((a) => (
          <button
            key={a.id}
            onClick={() => { setActive(a.id); setVisibleCount(6); }}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              a.id === active
                ? "bg-purple-600 text-white shadow-md"
                : "bg-white text-slate-700 shadow-sm hover:bg-purple-50 dark:bg-zinc-900 dark:text-slate-200 dark:hover:bg-zinc-800"
            }`}
          >
            {a.title} ({bn(a.images.length)})
          </button>
        ))}
      </div>

      {album.caption && (
        <p className="mx-auto mb-6 max-w-3xl text-center text-slate-600 dark:text-slate-300">
          {album.caption}
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {album.images.slice(0, visibleCount).map((src, i) => (
          <button
            key={src}
            onClick={() => setLightbox(i)}
            className="group relative overflow-hidden rounded-2xl shadow-md transition hover:shadow-xl"
            aria-label={`${album.title} ছবি ${bn(i + 1)} বড় করে দেখুন`}
          >
            {/* পুরনো সাইট থেকে সরাসরি ছবি */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${OLD_SITE}/${src}`}
              alt={`${album.title} — ছবি ${bn(i + 1)}`}
              loading="lazy"
              className="h-48 w-full object-cover transition-transform duration-500 group-hover:scale-105 md:h-64"
            />
          </button>
        ))}
      </div>

      {album.images.length > 6 && (
        <div className="mt-6 text-center">
          {visibleCount < album.images.length ? (
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + 8)}
              className="rounded-full bg-purple-600 px-6 py-2.5 font-semibold text-white shadow-md transition hover:bg-purple-700"
            >
              আরও দেখুন
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setVisibleCount(6)}
              className="rounded-full bg-white px-6 py-2.5 font-semibold text-purple-700 shadow-md transition hover:bg-purple-50 dark:bg-zinc-900 dark:text-purple-300"
            >
              কম দেখুন
            </button>
          )}
        </div>
      )}

      {lightbox !== null && (
        <GalleryLightbox
          images={album.images.map((src, i) => ({
            src: `${OLD_SITE}/${src}`,
            title: `${album.title} — ছবি ${bn(i + 1)}`,
          }))}
          initialIndex={lightbox}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
