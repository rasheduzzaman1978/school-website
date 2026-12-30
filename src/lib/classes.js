// শ্রেণির অভিন্ন তালিকা — সব ড্রপডাউন/ফিল্টারে এখান থেকে নেওয়া হবে।
// সংরক্ষিত মান: প্রাক-প্রাথমিক ৪+/৫+ হুবহু, বাকিগুলো পুরনো ডাটার
// সঙ্গে মিলিয়ে "প্রথম/দ্বিতীয়/তৃতীয়/চতুর্থ/পঞ্চম" (লেবেলে "শ্রেণি" যোগ হয়)।

import { normalizeDigits } from "./studentId";

export const CLASS_OPTIONS = [
  { value: "প্রাক-প্রাথমিক ৪+", label: "প্রাক-প্রাথমিক ৪+" },
  { value: "প্রাক-প্রাথমিক ৫+", label: "প্রাক-প্রাথমিক ৫+" },
  { value: "প্রথম", label: "প্রথম শ্রেণি" },
  { value: "দ্বিতীয়", label: "দ্বিতীয় শ্রেণি" },
  { value: "তৃতীয়", label: "তৃতীয় শ্রেণি" },
  { value: "চতুর্থ", label: "চতুর্থ শ্রেণি" },
  { value: "পঞ্চম", label: "পঞ্চম শ্রেণি" },
];

export const CLASSES = CLASS_OPTIONS.map((c) => c.value);

export const PRE_PRIMARY_CLASSES = ["প্রাক-প্রাথমিক ৪+", "প্রাক-প্রাথমিক ৫+"];

export const isPrePrimaryClass = (value) =>
  PRE_PRIMARY_CLASSES.includes(classLabel(value));

// নানা আকারের শ্রেণির মান → সংরক্ষিত (canonical) মান
// যেমন: "প্রথম শ্রেণি"/১/1 → "প্রথম", "৪+"/"প্রাক-প্রাথমিক (৪+)" → "প্রাক-প্রাথমিক ৪+"
export const classLabel = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return raw;
  const text = normalizeDigits(raw)
    .replace(/য\u09bc/g, "য়")
    .replace(/\s+/g, " ");
  if (CLASSES.includes(text)) return text;
  const pre = /(?:প্রাক[-\s]?প্রাথমিক|pre[-\s]?primary)?\s*\(?\s*([45])\s*\+?\s*\)?/i.exec(
    text
  );
  if (
    /প্রাক|pre/i.test(text) ||
    /^[45]\+$/.test(text) ||
    /^[45]\s*\+$/.test(text)
  ) {
    if (pre) return `প্রাক-প্রাথমিক ${"৪৫"[Number(pre[1]) - 4]}+`;
  }
  const withoutSuffix = text.replace(/\s*শ্রেণি\s*$/, "").trim();
  if (CLASSES.includes(withoutSuffix)) return withoutSuffix;
  const num = /^([1-5])(ম|য়|র্থ)?$/.exec(withoutSuffix);
  if (num) return CLASSES[Number(num[1]) + 1];
  return raw;
};

export const normalizeClassInput = classLabel;

// দেখানোর লেবেল: "প্রথম" → "প্রথম শ্রেণি", প্রাক-প্রাথমিক হুবহু
export const classDisplayLabel = (value) => {
  const canonical = classLabel(value);
  return (
    CLASS_OPTIONS.find((c) => c.value === canonical)?.label ||
    String(value ?? "")
  );
};

export const classIndex = (value) => CLASSES.indexOf(classLabel(value));

// পরের শ্রেণি (প্রমোশন): ৪+ → ৫+ → প্রথম → … → পঞ্চম → null (উত্তীর্ণ)
export const nextClass = (value) => {
  const idx = classIndex(value);
  if (idx < 0 || idx >= CLASSES.length - 1) return null;
  return CLASSES[idx + 1];
};

// লিঙ্গের মান একরূপ করা: সংরক্ষিত মান ছেলে/মেয়ে, দেখানো ছাত্র/ছাত্রী
export const GENDER_OPTIONS = [
  { value: "ছেলে", label: "ছাত্র" },
  { value: "মেয়ে", label: "ছাত্রী" },
];

export const normalizeGender = (value) => {
  const gender = String(value || "").trim().toLowerCase();
  if (["ছেলে", "ছাত্র", "male", "boy", "m"].includes(gender)) return "ছেলে";
  if (["মেয়ে", "মেয়ে", "ছাত্রী", "female", "girl", "f"].includes(gender))
    return "মেয়ে";
  return "";
};
