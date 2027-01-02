// মোবাইল নম্বর যাচাই: ঠিক ১১ ডিজিট, বেশিও না কমও না (01 দিয়ে শুরু)।
// বাংলা সংখ্যা চলবে; স্পেস/হাইফেন বাদ যাবে;
// +880 / 880 দিয়ে শুরু হলে 0 বসিয়ে ১১ ডিজিটে রূপান্তর হয়।

import { normalizeDigits } from "./studentId";

export const MOBILE_ERROR_MESSAGE =
  "মোবাইল নম্বর ১১ ডিজিটের হতে হবে (যেমন: ০১৭১৬৬৫১৯৪৬)";

export const normalizeMobile = (value) => {
  let digits = normalizeDigits(value).replace(/[\s\-()]/g, "");
  if (digits.startsWith("+880")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("880") && digits.length === 13)
    digits = "0" + digits.slice(3);
  return digits;
};

export const isValidMobile = (value) =>
  /^01[3-9]\d{8}$/.test(normalizeMobile(value));

// খালি থাকলে "" (ঐচ্ছিক ঘর); ভরা থাকলে ঠিক ১১ ডিজিট না হলে বার্তা
export const mobileError = (value) => {
  if (!String(value ?? "").trim()) return "";
  return isValidMobile(value) ? "" : MOBILE_ERROR_MESSAGE;
};

// মোবাইল দিয়ে সার্চ (শুধু লগইন-গেটেড পেজে): বাংলা/ইংরেজি সংখ্যা,
// +880 স্বাভাবিকীকরণ, আংশিক (শেষের ডিজিট) মিলও চলবে।
export const mobileSearchDigits = (value) => {
  let digits = normalizeDigits(value).replace(/[^\d+]/g, "");
  if (digits.startsWith("+880")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("880") && digits.length >= 12)
    digits = "0" + digits.slice(3);
  return digits.replace(/\D/g, "");
};

export const mobileMatchesQuery = (mobile, query) => {
  const q = mobileSearchDigits(query);
  const m = mobileSearchDigits(mobile);
  if (!m || q.length < 4) return false;
  // 01 দিয়ে শুরু হলে আংশিক prefix; নইলে শেষের ডিজিট মিলতে কমপক্ষে ৬ ডিজিট
  if (q.startsWith("01")) return m.startsWith(q) || m.includes(q);
  return q.length >= 6 && m.includes(q);
};

// সার্চ: পূর্ণ ১১ ডিজিট, +880, বাংলা সংখ্যা ও আংশিক ডিজিট—সবই চলবে।
