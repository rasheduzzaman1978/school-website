"use client";

import { useRef, useState } from "react";

import ImageEditorModal from "@/components/ImageEditorModal";

// ছবি/স্বাক্ষর আপলোড: প্রিভিউ + এডিট (ক্রপ/জুম/সাইজ) + বদলানো + মুছে ফেলা

export default function ProfileImageUpload({

  label,

  hint,

  value,

  onChange,

  kind = "photo", // photo | signature

}) {

  const inputRef = useRef(null);

  const [error, setError] = useState("");

  const [editing, setEditing] = useState(null); // data URI being edited

  const pick = (e) => {

    const file = e.target.files?.[0];

    e.target.value = "";

    if (!file) return;

    setError("");

    const reader = new FileReader();

    reader.onload = () => setEditing(reader.result);

    reader.onerror = () => setError("ছবি পড়া যায়নি। অন্য ছবি দিন।");

    reader.readAsDataURL(file);

  };

  return (

    <div>

      <p className="mb-1 text-sm font-semibold text-slate-700 dark:text-slate-200">

        {label}

      </p>

      <div

        className={`flex items-center justify-center overflow-hidden rounded-xl border border-slate-300 bg-white dark:border-white/10 ${

          kind === "signature" ? "h-24 w-full" : "mx-auto aspect-[30/38] w-full max-w-[190px]"

        }`}

      >

        {value ? (

          // eslint-disable-next-line @next/next/no-img-element

          <img

            src={value}

            alt={label}

            className="max-h-full max-w-full object-contain"

          />

        ) : (

          <span className="px-2 text-center text-sm text-slate-400">

            {kind === "signature" ? "✍️ স্বাক্ষর দেওয়া হয়নি" : "👤 ছবি দেওয়া হয়নি"}

          </span>

        )}

      </div>

      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}

      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}

      <div className="mt-2 flex flex-wrap gap-2">

        <button

          type="button"

          onClick={() => inputRef.current?.click()}

          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700"

        >

          {value ? "বদলান" : "আপলোড করুন"}

        </button>

        {value && (

          <>

            <button

              type="button"

              onClick={() => setEditing(value)}

              className="rounded-lg border border-emerald-600 px-3 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"

            >

              ✂️ এডিট করুন

            </button>

            <button

              type="button"

              onClick={() => onChange(null)}

              className="rounded-lg border border-red-600 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50"

            >

              মুছে ফেলুন

            </button>

          </>

        )}

      </div>

      <input

        ref={inputRef}

        type="file"

        accept="image/*"

        className="hidden"

        onChange={pick}

      />

      {editing && (

        <ImageEditorModal

          src={editing}

          kind={kind}

          onClose={() => setEditing(null)}

          onApply={(uri) => {

            onChange(uri);

            setEditing(null);

          }}

        />

      )}

    </div>

  );

}
