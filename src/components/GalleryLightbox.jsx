"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const bn = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);

/**
 * গ্যালারি লাইটবক্স — ডানে-বামে অ্যারো, কিবোর্ড ও সোয়াইপ দিয়ে ছবি বদলানো যায়।
 * images: [{ src, title }]  initialIndex: কোন ছবি দিয়ে শুরু হবে
 */
export default function GalleryLightbox({ images, initialIndex = 0, onClose }) {
  const [index, setIndex] = useState(initialIndex);
  const touchStartX = useRef(null);
  const total = images.length;
  const current = images[index];

  const goPrev = useCallback(() => {
    setIndex((i) => (i - 1 + total) % total);
  }, [total]);

  const goNext = useCallback(() => {
    setIndex((i) => (i + 1) % total);
  }, [total]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [goPrev, goNext, onClose]);

  if (!current) return null;

  const arrowClass =
    "absolute top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-3xl font-bold text-white shadow-lg backdrop-blur transition hover:bg-white/30 focus:outline-none focus:ring-2 focus:ring-white sm:h-14 sm:w-14";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 print:hidden"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="বড় ছবি"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(dx) < 40) return;
        if (dx < 0) goNext();
        else goPrev();
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={current.src}
        alt={current.title || "বড় ছবি"}
        className="max-h-[85vh] max-w-full select-none rounded-xl object-contain"
        draggable={false}
        onClick={(e) => e.stopPropagation()}
      />

      {total > 1 && (
        <>
          <button
            type="button"
            aria-label="আগের ছবি"
            className={`${arrowClass} left-2 sm:left-4`}
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="পরের ছবি"
            className={`${arrowClass} right-2 sm:right-4`}
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
          >
            ›
          </button>
        </>
      )}

      <button
        type="button"
        aria-label="বন্ধ করুন"
        className="absolute right-4 top-4 rounded-full bg-white/10 px-4 py-2 font-bold text-white hover:bg-white/20"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        ✕ বন্ধ
      </button>

      <div className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-white">
        {current.title && (
          <p className="mb-1 text-base font-semibold drop-shadow">{current.title}</p>
        )}
        <p className="text-sm text-white/80">
          {bn(index + 1)} / {bn(total)}
        </p>
      </div>
    </div>
  );
}
