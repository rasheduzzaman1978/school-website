// শিক্ষার্থী তথ্য (student-info) পেজগুলোর অভিন্ন সহায়ক ফাংশন

import { normalizeDigits } from "../../lib/studentId";

export const CLASSES = ["প্রথম", "দ্বিতীয়", "তৃতীয়", "চতুর্থ", "পঞ্চম"];
export const SECTIONS = ["ক", "খ"];
export const STATUSES = [
  { value: "active", label: "অধ্যয়নরত" },
  { value: "graduated", label: "উত্তীর্ণ" },
  { value: "left", label: "চলে গেছে" },
];
export const GENDERS = ["ছেলে", "মেয়ে"];

export const statusLabel = (value) =>
  STATUSES.find((s) => s.value === value)?.label || value || "—";

// আইডি/সংখ্যার অভিন্ন সহায়ক ফাংশন (src/lib/studentId.js থেকে)
export { normalizeDigits };
export {
  STUDENT_ID_TOO_LONG_MESSAGE,
  canonicalStudentId,
  formatStudentId,
  isStudentIdTooLong,
  isValidStudentId,
  normalizeStudentId,
  toBengaliDigits,
} from "../../lib/studentId";

// শ্রেণির মান (বাংলা নাম / সংখ্যা / বাংলা সংখ্যা) → বাংলা নাম
export const classLabel = (value) => {
  const raw = String(value ?? "").trim();
  if (CLASSES.includes(raw)) return raw;
  const num = Number(normalizeDigits(raw).replace(/[^\d]/g, ""));
  if (num >= 1 && num <= 5) return CLASSES[num - 1];
  return raw;
};

export const classIndex = (value) => CLASSES.indexOf(classLabel(value));

// মোবাইল নম্বর: বাংলা সংখ্যা → ইংরেজি, স্পেস/হাইফেন বাদ
export const normalizeMobile = (value) =>
  normalizeDigits(value).replace(/[\s-]/g, "");

// ব্যাকএন্ডের নানা আকারের উত্তরে শিক্ষার্থীর তালিকা বের করা
export const extractStudents = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.students)) return data.students;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.preview)) return data.preview;
  if (Array.isArray(data?.changes)) return data.changes;
  return [];
};

export const extractStudent = (data) => data?.student || data?.data || data;

// আমাদের নিজস্ব প্রক্সি API (/api/student-info/...) কল করা
export async function apiFetch(path, options = {}) {
  const res = await fetch(`/api/student-info${path}`, {
    cache: "no-store",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { ok: res.ok, status: res.status, data };
}

export const sortStudents = (list) =>
  [...list].sort((a, b) => {
    const byClass = classIndex(a.currentClass) - classIndex(b.currentClass);
    if (byClass !== 0) return byClass;
    const bySection = String(a.currentSection || "").localeCompare(
      String(b.currentSection || ""),
      "bn"
    );
    if (bySection !== 0) return bySection;
    return (Number(a.currentRoll) || 0) - (Number(b.currentRoll) || 0);
  });
