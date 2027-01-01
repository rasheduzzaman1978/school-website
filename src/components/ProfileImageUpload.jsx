"use client";

import { useRef, useState } from "react";
import { photoToDataUri, signatureToDataUri } from "@/lib/profile-image";

// ছবি/স্বাক্ষর আপলোড: প্রিভিউ + বদলানো + মুছে ফেলা
export default function ProfileImageUpload({
  label,
  hint,
  value,
  onChange,
  kind = "photo", // photo | signature
}) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    try {
      const uri =
        kind === "signature"
          ? await signatureToDataUri(file)
          : await photoToDataUri(file);
      onChange(uri);
    } catch {
      setError("ছবি পড়া যায়নি। অন্য ছবি দিন।");
    }
  };

  return (
    <div>
      <p className="mb-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
        {label}
      </p>
      <div
        className={`flex items-center justify-center overflow-hidden rounded-xl border border-slate-300 bg-white dark:border-white/10 ${
          kind === "signature" ? "h-24" : "h-36"
        }`}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value}
            alt={label}
            className={
              kind === "signature"
                ? "max-h-full max-w-full object-contain"
                : "h-full w-full object-cover"
            }
          />
        ) : (
          <span className="text-sm text-slate-400">
            {kind === "signature" ? "✍️ স্বাক্ষর দেওয়া হয়নি" : "👤 ছবি দেওয়া হয়নি"}
          </span>
        )}
      </div>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          {value ? "বদলান" : "আপলোড করুন"}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="rounded-lg border border-red-600 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50"
          >
            মুছে ফেলুন
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={pick}
      />
    </div>
  );
}
