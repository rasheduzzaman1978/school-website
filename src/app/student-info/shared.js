// শিক্ষার্থী তথ্য (student-info) পেজগুলোর অভিন্ন সহায়ক ফাংশন

import { normalizeDigits } from "../../lib/studentId";

export {
  CLASS_OPTIONS,
  CLASSES,
  GENDER_OPTIONS,
  classDisplayLabel,
  classIndex,
  classLabel,
  isPrePrimaryClass,
  nextClass,
  normalizeClassInput,
  normalizeGender,
} from "../../lib/classes";
import { classIndex } from "../../lib/classes";
export { SECTIONS, SECTION_NA, normalizeSection, isSectionNA, sectionDisplay, sectionLabel } from "../../lib/sections";
export const STATUSES = [
  { value: "active", label: "অধ্যয়নরত" },
  { value: "promoted", label: "শ্রেণি প্রোমোশন" },
  { value: "repeat", label: "পুনরাবৃত্তি" },
  { value: "completed", label: "পঞ্চম শ্রেণি সমাপ্ত" },
  { value: "left", label: "অন্যত্র চলে গেছে" },
  { value: "inactive", label: "নিষ্ক্রিয়" },
];
const STATUS_ALIASES = {
  active: "active", "অধ্যয়নরত": "active",
  promoted: "promoted", "শ্রেণি প্রোমোশন": "promoted",
  repeat: "repeat", "পুনরাবৃত্তি": "repeat",
  completed: "completed", graduated: "completed",
  "পঞ্চম শ্রেণি সমাপ্ত": "completed", "উত্তীর্ণ": "completed",
  left: "left", "অন্যত্র চলে গেছে": "left", "চলে গেছে": "left",
  "বিদ্যালয় ত্যাগ": "left",
  inactive: "inactive", "নিষ্ক্রিয়": "inactive", "নিষ্ক্রিয়": "inactive",
};
export const normalizeStatus = (value) =>
  STATUS_ALIASES[String(value || "active").trim()] || "active";
// বর্তমানে অধ্যয়নরত (সংখ্যা/হাজিরা/প্রমোশনে ধরা হবে)
export const isCurrentStatus = (value) =>
  ["active", "promoted", "repeat"].includes(normalizeStatus(value));
export const GENDERS = ["ছেলে", "মেয়ে"];

export const statusLabel = (value) =>
  STATUSES.find((s) => s.value === normalizeStatus(value))?.label || "—";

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


// মোবাইল নম্বর: ঠিক ১১ ডিজিটের যাচাইসহ (src/lib/mobile.js)
export {
  MOBILE_ERROR_MESSAGE,
  isValidMobile,
  mobileError,
  normalizeMobile,
} from "../../lib/mobile";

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
