// শিক্ষার্থী তথ্য (student-info) পেজগুলোর অভিন্ন সহায়ক ফাংশন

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

// বাংলা সংখ্যা → ইংরেজি সংখ্যা
export const normalizeDigits = (value) =>
  String(value ?? "")
    .trim()
    .replace(/[০-৯]/g, (digit) => "০১২৩৪৫৬৭৮৯".indexOf(digit));

// ইংরেজি সংখ্যা → বাংলা সংখ্যা (প্রদর্শনের জন্য)
export const toBengaliDigits = (value) =>
  String(value ?? "").replace(/\d/g, (digit) => "০১২৩৪৫৬৭৮৯"[digit]);

// আইডি canonical রূপ: ২০২৭-০০১ / 2027-1 / 20270001 → 2027-0001
export const canonicalStudentId = (value) => {
  const cleaned = normalizeDigits(value).replace(/[-–—\s]/g, "");
  const match = cleaned.match(/^(\d{4})(\d+)$/);
  if (!match) return String(value || "").trim();
  return `${match[1]}-${match[2].padStart(4, "0")}`;
};

export const isValidStudentId = (value) =>
  /^\d{4}-\d{4,}$/.test(canonicalStudentId(value));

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
