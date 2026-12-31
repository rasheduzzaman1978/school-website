"use client";

// জন্মতারিখ/তারিখের ঘর: কীবোর্ডে DD-MM-YYYY লেখা যাবে (বাংলা/ইংরেজি সংখ্যা,
// ড্যাশ নিজে নিজে বসবে), পাশে ক্যালেন্ডার বাটনেও বাছা যাবে।
// value: ISO (YYYY-MM-DD) বা কাঁচা লেখা; onChange: { target: { value } }
// আকারে পাঠায় — সঠিক তারিখ হলে ISO, নইলে কাঁচা লেখা (ভুল বার্তাসহ)।

import { useEffect, useRef, useState } from "react";
import {
  formatDobBn,
  parseDateInput,
  toIsoDate,
} from "@/lib/bengaliDateWords";

const formatTyped = (raw) => {
  const digits = String(raw || "")
    .replace(/[^0-9০-৯]/g, "")
    .slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
};

export default function DateInput({
  value,
  onChange,
  className = "",
  placeholder = "যেমন: ১২-০৬-২০১৬",
}) {
  const [text, setText] = useState(() =>
    value ? formatDobBn(value) : ""
  );
  const focusedRef = useRef(false);
  const pickerRef = useRef(null);
  const lastEmittedRef = useRef(value || "");

  // বাইরে থেকে মান বদলালে (শিক্ষার্থী বাছাই/ফরম রিসেট) ঘর মিলিয়ে নেওয়া
  useEffect(() => {
    if (focusedRef.current) return;
    if (!value) {
      setText("");
      lastEmittedRef.current = "";
      return;
    }
    const iso = toIsoDate(value);
    if (iso && iso !== lastEmittedRef.current) {
      setText(formatDobBn(iso));
      lastEmittedRef.current = iso;
    }
  }, [value]);

  const emit = (nextText) => {
    const iso = toIsoDate(nextText);
    const out = iso || nextText;
    lastEmittedRef.current = out;
    onChange?.({ target: { value: out } });
  };

  const handleChange = (e) => {
    const next = formatTyped(e.target.value);
    setText(next);
    emit(next);
  };

  const digits = text.replace(/[^0-9০-৯]/g, "");
  const error =
    text === ""
      ? ""
      : digits.length < 8
        ? "তারিখ DD-MM-YYYY আকারে লিখুন (যেমন: ১২-০৬-২০১৬)"
        : parseDateInput(text)
          ? ""
          : "সঠিক তারিখ দিন (যেমন: ১২-০৬-২০১৬)";

  return (
    <div>
      <div className="relative">
        <input
          type="text"
          inputMode="numeric"
          className={`${className} pr-11 ${
            error ? "border-red-500 focus:border-red-500" : ""
          }`}
          value={text}
          onChange={handleChange}
          onFocus={() => {
            focusedRef.current = true;
          }}
          onBlur={() => {
            focusedRef.current = false;
            const iso = toIsoDate(text);
            if (iso) setText(formatDobBn(iso));
          }}
          placeholder={placeholder}
          maxLength={10}
          aria-invalid={Boolean(error)}
        />
        <button
          type="button"
          aria-label="ক্যালেন্ডার থেকে তারিখ বাছুন"
          title="ক্যালেন্ডার থেকে তারিখ বাছুন"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-1.5 py-1 text-base leading-none text-slate-500 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
          onClick={() => {
            const picker = pickerRef.current;
            if (!picker) return;
            try {
              picker.showPicker();
            } catch {
              picker.focus();
              picker.click();
            }
          }}
        >
          📅
        </button>
        <input
          ref={pickerRef}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 h-0 w-0 opacity-0"
          value={toIsoDate(text)}
          onChange={(e) => {
            const iso = e.target.value;
            setText(iso ? formatDobBn(iso) : "");
            lastEmittedRef.current = iso;
            onChange?.({ target: { value: iso } });
          }}
        />
      </div>
      {error && (
        <p className="mt-1 text-xs font-semibold text-red-600">{error}</p>
      )}
    </div>
  );
}

// কীবোর্ড ও ক্যালেন্ডার—দুইভাবেই তারিখ দেওয়া যাবে।
