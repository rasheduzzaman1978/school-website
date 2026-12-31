"use client";

import { useState } from "react";
import Image from "next/image";
import GalleryLightbox from "@/components/GalleryLightbox";

export default function ExtraGallery({ images }) {
  const [lightbox, setLightbox] = useState(null);
  const [visibleCount, setVisibleCount] = useState(4);

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
        {images.slice(0, visibleCount).map((image, i) => (
          <button
            key={image.id}
            type="button"
            onClick={() => setLightbox(i)}
            aria-label={`${image.title} বড় করে দেখুন`}
            className="group relative overflow-hidden rounded-2xl text-left shadow-md transition-all duration-300 hover:shadow-xl"
          >
            <Image
              src={image.src}
              alt={image.title}
              width={400}
              height={300}
              className="h-64 w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <h3 className="text-lg font-bold text-white">{image.title}</h3>
            </div>
          </button>
        ))}
      </div>

      {images.length > 4 && (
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
              onClick={() => setVisibleCount(4)}
              className="rounded-full bg-white px-6 py-2.5 font-semibold text-purple-700 shadow-md transition hover:bg-purple-50 dark:bg-zinc-900 dark:text-purple-300"
            >
              কম দেখুন
            </button>
          )}
        </div>
      )}

      {lightbox !== null && (
        <GalleryLightbox
          images={images.map((image) => ({ src: image.src, title: image.title }))}
          initialIndex={lightbox}
          onClose={() => setLightbox(null)}
        />
      )}
    </>
  );
}
