// রোল ও বিষয়ভিত্তিক নম্বরের ইনপুট নিয়ম:
// - শুধু সংখ্যা (বাংলা/ইংরেজি ডিজিট) ঢুকবে, অন্য কিছু বাদ
// - নম্বর সর্বোচ্চ ১০০
// - ৩৩-এর কম নম্বর লাল দেখাবে (অনুপস্থিত/খালি হলে নয়)

import { normalizeDigits } from "./studentId";

// সংখ্যা ছাড়া সব বাদ; বাংলা ডিজিট যেমন লেখা তেমনই থাকে
export const sanitizeDigits = (value, maxLength = 3) =>
  String(value ?? "")
    .replace(/[^0-9০-৯]/g, "")
    .slice(0, maxLength);

// নম্বরের ঘর: শুধু সংখ্যা, সর্বোচ্চ ১০০ (বেশি লিখলে ১০০-তেই আটকে যাবে)
export const sanitizeMark = (value) => {
  const digits = sanitizeDigits(value, 3);
  if (digits === "") return "";
  if (Number(normalizeDigits(digits)) > 100) {
    return /[০-৯]/.test(digits) ? "১০০" : "100";
  }
  return digits;
};

// ৩৩-এর কম হলে ফেল/লাল; খালি বা অনুপস্থিত হলে নয়
export const isFailMark = (value, attendance) => {
  if (attendance === "অনুপস্থিত") return false;
  if (value === "" || value === null || value === undefined) return false;
  const mark = Number(normalizeDigits(value));
  return Number.isFinite(mark) && mark < 33;
};

// কোনো বিষয়ে ৩৩-এর কম আছে কিনা (ফলাফলের তালিকায় মোট লাল করার জন্য)
export const hasFailSubject = (result) => {
  if (!result || result.attendance === "অনুপস্থিত") return false;
  return Object.values(result.subjects || {}).some((mark) =>
    isFailMark(mark, result.attendance)
  );
};

export const FAIL_MARK_CLASS = "font-extrabold text-red-600 dark:text-red-400";
