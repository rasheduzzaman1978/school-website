// ফলাফল প্রকাশ নিয়ন্ত্রণের অভিন্ন নিয়ম (client + server দুই জায়গাতেই চলে)।
// ডিফল্ট: ২০২৬ ও আগের সব প্রকাশিত; পরের বছরগুলো Admin প্রকাশ/নির্ধারণ
// না করা পর্যন্ত অপ্রকাশিত। publishAt পার হলে নিজে থেকে প্রকাশিত।
export const RESULT_EXAMS = [
  { label: "প্রথম প্রান্তিক মূল্যায়ন", value: "১ম প্রান্তিক মূল্যায়ন" },
  { label: "দ্বিতীয় প্রান্তিক মূল্যায়ন", value: "২য় প্রান্তিক মূল্যায়ন" },
  { label: "চূড়ান্ত/বার্ষিক মূল্যায়ন", value: "চূড়ান্ত মূল্যায়ন" },
];
export const RESULT_PUBLISH_YEARS = [2026, 2027, 2028, 2029, 2030];
export const RESULT_PUBLISH_DEFAULT_YEAR = 2026;

export const normalizeExamName = (value) =>
  String(value || "")
    .trim()
    .replace(/য\u09bc/g, "\u09df")
    .replace(/\s+/g, " ");

export const resultPublishKey = (year, examName) =>
  `${Number(year)}|${normalizeExamName(examName)}`;

export const isResultPublished = (year, examName, entries, now = new Date()) => {
  const entry = entries?.[resultPublishKey(year, examName)];
  if (entry) {
    if (entry.published === true) return true;
    if (entry.publishAt && new Date(entry.publishAt) <= now) return true;
    return false;
  }
  const y = Number(year);
  return Number.isInteger(y) && y <= RESULT_PUBLISH_DEFAULT_YEAR;
};

export const toBengaliDigits = (value) =>
  String(value ?? "").replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);

// Asia/Dhaka অনুযায়ী বাংলা তারিখ ও সময়, যেমন: ৫ জানুয়ারি ২০২৭, সকাল ১০:০০
export const formatPublishDateTime = (publishAt) => {
  if (!publishAt) return "";
  const date = new Date(publishAt);
  if (Number.isNaN(date.getTime())) return "";
  const dateText = new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
  const timeText = new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
  return `${dateText} ${timeText}`;
};

export const resultPublishMessage = (year, examName, entries) => {
  const entry = entries?.[resultPublishKey(year, examName)];
  if (entry?.message) return entry.message;
  if (entry?.publishAt) {
    return `ফলাফল প্রকাশের কাজ চলছে। আগামী ${formatPublishDateTime(entry.publishAt)}-এ ফলাফল প্রকাশ করা হবে।`;
  }
  return "ফলাফল প্রকাশের কাজ চলছে। শীঘ্রই ফলাফল প্রকাশ করা হবে।";
};
// বিল্ড পুনরায় চেষ্টা
