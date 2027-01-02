// শিক্ষার্থী আইডি: হাইফেন ছাড়া YYYYNNNN আকারে (যেমন: 20260001, প্রদর্শনে ২০২৬০০০১)।
// শর্টহ্যান্ড লেখাও চলবে — সবই canonical রূপে বদলে যায়:
//   ২৬১ / ২৬০১ / ২৬০০১ / ২৬০০০১ / ২০২৬০০০১ / 261 / 2026-0001 → 20260001
// নিয়ম: বাংলা সংখ্যা → ইংরেজি, সংখ্যা ছাড়া বাকি সব বাদ;
//   "20" দিয়ে শুরু ও দৈর্ঘ্য ≥ ৫ হলে বছর = প্রথম ৪ সংখ্যা, ক্রমিক = বাকিটা;
//   নইলে দৈর্ঘ্য ৩–৬ হলে বছর = 2000 + প্রথম ২ সংখ্যা, ক্রমিক = বাকিটা।
//   ক্রমিক ৪ ঘরে zero-pad করা হয়; বছর 2015–2099 ও ক্রমিক ≥ 1 হতে হবে।

// বাংলা সংখ্যা → ইংরেজি সংখ্যা
export const normalizeDigits = (value) =>
  String(value ?? "")
    .trim()
    .replace(/[০-৯]/g, (digit) => "০১২৩৪৫৬৭৮৯".indexOf(digit));

// পাসওয়ার্ডের বাংলা সংখ্যা → ইংরেজি সংখ্যা (বাকি অক্ষর হুবহু, trim নয়)।
// পাসওয়ার্ড বসানো ও লগইন—সব জায়গায় একই নিয়ম, যাতে ১১২২৩৩৪৪ আর
// 11223344 একই পাসওয়ার্ড হিসেবে কাজ করে।
export const normalizePasswordDigits = (value) =>
  String(value ?? "").replace(/[০-৯]/g, (digit) => "০১২৩৪৫৬৭৮৯".indexOf(digit));

// ইংরেজি সংখ্যা → বাংলা সংখ্যা (প্রদর্শনের জন্য)
export const toBengaliDigits = (value) =>
  String(value ?? "").replace(/\d/g, (digit) => "০১২৩৪৫৬৭৮৯"[digit]);

// যেকোনো আকারের আইডি → canonical "YYYYNNNN"; সঠিক আকার না হলে null
export const normalizeStudentId = (value) => {
  const digits = normalizeDigits(value).replace(/\D/g, "");
  let year;
  let serial;
  if (digits.startsWith("20") && digits.length >= 5) {
    year = Number(digits.slice(0, 4));
    serial = digits.slice(4);
  } else if (digits.length >= 3 && digits.length <= 6) {
    year = 2000 + Number(digits.slice(0, 2));
    serial = digits.slice(2);
  } else {
    return null;
  }
  if (year < 2015 || year > 2099) return null;
  if (!serial || serial.length > 4 || Number(serial) < 1) return null;
  return `${year}${serial.padStart(4, "0")}`;
};

// পুরনো কোডের জন্য: সঠিক হলে canonical, নইলে মূল লেখাটাই (সার্ভার যাচাই করবে)
export const canonicalStudentId = (value) =>
  normalizeStudentId(value) ?? String(value ?? "").trim();

export const isValidStudentId = (value) => normalizeStudentId(value) !== null;

export const STUDENT_ID_TOO_LONG_MESSAGE =
  "আইডি সর্বোচ্চ ৮ ডিজিটের হবে (যেমন: ২০২৬০০০১)";

// আইডি ৮ ডিজিটের বেশি কিনা: সরাসরি ৯+ ডিজিট, অথবা শর্টহ্যান্ডে ক্রমিক ৪ ঘরের বেশি
// (যেমন: 202600001 বা 2600001 — দুটোই canonical রূপে ৯ ডিজিট হয়ে যায়)
export const isStudentIdTooLong = (value) => {
  const digits = normalizeDigits(value).replace(/\D/g, "");
  if (digits.length > 8) return true;
  if (digits.startsWith("20") && digits.length >= 5) {
    return digits.slice(4).length > 4;
  }
  if (digits.length >= 3 && digits.length <= 8) {
    return digits.slice(2).length > 4;
  }
  return false;
};

// প্রদর্শনের রূপ: বাংলা সংখ্যায়, হাইফেন ছাড়া (পুরনো হাইফেনসহ আইডিও ঠিক হয়ে আসে)
export const formatStudentId = (value) => {
  const canonical = normalizeStudentId(value);
  if (canonical) return toBengaliDigits(canonical);
  const cleaned = String(value ?? "").replace(/[-–—\s]/g, "");
  return cleaned ? toBengaliDigits(cleaned) : "";
};
