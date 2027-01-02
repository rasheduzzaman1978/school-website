"use client";

import { useState } from "react";
import GalleryLightbox from "@/components/GalleryLightbox";
import { OLD_SITE } from "@/components/InfoPage";

/**
 * বৃত্তি পেজের ছবি — গ্যালারি পেজের মতো গ্রিড, প্রথমে ৬টি,
 * "আরও দেখুন" চাপলে আরও ৮টি, ক্লিকে লাইটবক্স (অ্যারো/সোয়াইপ/কিবোর্ড)।
 * images: [{ src, title }] — src পুরনো সাইটের আপেক্ষিক পথ
 */
export default function ScholarshipGallery({ images }) {
  const [lightbox, setLightbox] = useState(null);
  const [visibleCount, setVisibleCount] = useState(6);

  return (
    <div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {images.slice(0, visibleCount).map((image, i) => (
          <button
            key={image.src}
            type="button"
            onClick={() => setLightbox(i)}
            className="group relative overflow-hidden rounded-2xl shadow-md transition hover:shadow-xl"
            aria-label={`${image.title} বড় করে দেখুন`}
          >
            {/* পুরনো সাইট থেকে সরাসরি ছবি */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${OLD_SITE}/${image.src}`}
              alt={image.title}
              loading="lazy"
              className="h-48 w-full object-cover object-top transition-transform duration-500 group-hover:scale-105 md:h-64"
            />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3 pb-2.5 pt-8 text-center text-sm font-semibold text-white">
              {image.title}
            </span>
          </button>
        ))}
      </div>

      {images.length > 6 && (
        <div className="mt-6 text-center">
          {visibleCount < images.length ? (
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
          images={images.map((image) => ({
            src: `${OLD_SITE}/${image.src}`,
            title: image.title,
          }))}
          initialIndex={lightbox}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
