"use client";

import { useState } from "react";
import Image from "next/image";
import GalleryLightbox from "@/components/GalleryLightbox";

export default function ExtraGallery({ images }) {
  const [lightbox, setLightbox] = useState(null);

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
        {images.map((image, i) => (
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
