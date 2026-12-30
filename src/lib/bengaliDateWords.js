// জন্মতারিখ: পার্স, প্রদর্শন (DD-MM-YYYY) ও কথায় রূপান্তর
// যেমন: 2016-06-12 → ১২-০৬-২০১৬ (কথায়: বারো জুন দুই হাজার ষোলো)

import { normalizeDigits, toBengaliDigits } from "./studentId";

const DAY_WORDS = [
  "",
  "এক",
  "দুই",
  "তিন",
  "চার",
  "পাঁচ",
  "ছয়",
  "সাত",
  "আট",
  "নয়",
  "দশ",
  "এগারো",
  "বারো",
  "তেরো",
  "চৌদ্দ",
  "পনেরো",
  "ষোলো",
  "সতেরো",
  "আঠারো",
  "ঊনিশ",
  "বিশ",
  "একুশ",
  "বাইশ",
  "তেইশ",
  "চব্বিশ",
  "পঁচিশ",
  "ছাব্বিশ",
  "সাতাশ",
  "আটাশ",
  "ঊনত্রিশ",
  "ত্রিশ",
  "একত্রিশ",
];

const MONTH_NAMES = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
];

// ০-৯৯ কথায় (বছরের শেষ দুই অঙ্কের জন্য)
const under100Words = (n) => {
  if (n === 0) return "";
  if (n <= 31) return DAY_WORDS[n];
  const tens = ["", "", "", "ত্রিশ", "চল্লিশ", "পঞ্চাশ", "ষাট", "সত্তর", "আশি", "নব্বই"];
  const ones = ["", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়"];
  const special = {
    32: "বত্রিশ", 33: "তেত্রিশ", 34: "চৌত্রিশ", 35: "পঁয়ত্রিশ", 36: "ছত্রিশ",
    37: "সাঁইত্রিশ", 38: "আটত্রিশ", 39: "ঊনচল্লিশ", 41: "একচল্লিশ",
    42: "বিয়াল্লিশ", 43: "তেতাল্লিশ", 44: "চুয়াল্লিশ", 45: "পঁয়তাল্লিশ",
    46: "ছেচল্লিশ", 47: "সাতচল্লিশ", 48: "আটচল্লিশ", 49: "ঊনপঞ্চাশ",
    51: "একান্ন", 52: "বায়ান্ন", 53: "তিপ্পান্ন", 54: "চুয়ান্ন", 55: "পঞ্চান্ন",
    56: "ছাপ্পান্ন", 57: "সাতান্ন", 58: "আটান্ন", 59: "ঊনষাট", 61: "একষট্টি",
    62: "বাষট্টি", 63: "তেষট্টি", 64: "চৌষট্টি", 65: "পঁয়ষট্টি", 66: "ছেষট্টি",
    67: "সাতষট্টি", 68: "আটষট্টি", 69: "ঊনসত্তর", 71: "একাত্তর", 72: "বাহাত্তর",
    73: "তিয়াত্তর", 74: "চুয়াত্তর", 75: "পঁচাত্তর", 76: "ছিয়াত্তর", 77: "সাতাত্তর",
    78: "আটাত্তর", 79: "ঊনআশি", 81: "একাশি", 82: "বিরাশি", 83: "তিরাশি",
    84: "চুরাশি", 85: "পঁচাশি", 86: "ছিয়াশি", 87: "সাতাশি", 88: "আটাশি",
    89: "ঊননব্বই", 91: "একানব্বই", 92: "বিরানব্বই", 93: "তিরানব্বই",
    94: "চুরানব্বই", 95: "পঁচানব্বই", 96: "ছিয়ানব্বই", 97: "সাতানব্বই",
    98: "আটানব্বই", 99: "নিরানব্বই",
  };
  if (special[n]) return special[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o === 0 ? tens[t] : `${tens[t]} ${ones[o]}`;
};

const yearWords = (year) => {
  const y = Number(year);
  if (!y) return "";
  if (y >= 2000 && y < 2100) {
    const rest = y - 2000;
    return rest === 0 ? "দুই হাজার" : `দুই হাজার ${under100Words(rest)}`;
  }
  if (y >= 1900 && y < 2000) {
    const rest = y - 1900;
    return rest === 0 ? "এক হাজার নয়শো" : `এক হাজার নয়শো ${under100Words(rest)}`;
  }
  return toBengaliDigits(y);
};

// নানা আকারের তারিখ → {year, month, day} বা null
// চলবে: YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, বাংলা সংখ্যা
export const parseDateInput = (value) => {
  if (!value) return null;
  // Excel থেকে Date অবজেক্ট বা serial number এলে
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return {
      year: value.getFullYear(),
      month: value.getMonth() + 1,
      day: value.getDate(),
    };
  }
  if (typeof value === "number" && value > 20000 && value < 80000) {
    const dt = new Date(Date.UTC(1899, 11, 30) + Math.floor(value) * 86400000);
    return {
      year: dt.getUTCFullYear(),
      month: dt.getUTCMonth() + 1,
      day: dt.getUTCDate(),
    };
  }
  const text = normalizeDigits(String(value).trim());
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  let year, month, day;
  if (m) {
    year = +m[1];
    month = +m[2];
    day = +m[3];
  } else {
    m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(text);
    if (!m) return null;
    day = +m[1];
    month = +m[2];
    year = +m[3];
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  )
    return null;
  return { year, month, day };
};

// সংরক্ষণের আকার: YYYY-MM-DD (ভুল হলে "")
export const toIsoDate = (value) => {
  const p = parseDateInput(value);
  if (!p) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
};

// প্রদর্শন: ১২-০৬-২০১৬
export const formatDobBn = (value) => {
  const p = parseDateInput(value);
  if (!p) return value ? toBengaliDigits(value) : "";
  const pad = (n) => String(n).padStart(2, "0");
  return toBengaliDigits(`${pad(p.day)}-${pad(p.month)}-${p.year}`);
};

// কথায়: বারো জুন দুই হাজার ষোলো
export const dateInWordsBn = (value) => {
  const p = parseDateInput(value);
  if (!p) return "";
  return `${DAY_WORDS[p.day]} ${MONTH_NAMES[p.month - 1]} ${yearWords(p.year)}`;
};

// আজকের তারিখ DD-MM-YYYY বাংলায় (সনদপত্রের তারিখের জন্য)
export const todayBn = () => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).formatToParts(new Date());
  const get = (t) => parts.find((x) => x.type === t)?.value || "";
  return toBengaliDigits(`${get("day")}-${get("month")}-${get("year")}`);
};
