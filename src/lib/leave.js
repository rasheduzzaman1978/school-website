// ছুটির দরখাস্তের সহায়ক: দিন হিসাব, সংখ্যা কথায়, তারিখ/সময় বাংলায়।
// বছরে মোট নৈমিত্তিক ছুটি ২০ দিন (শিক্ষক ও প্রধান শিক্ষক)।

import { toBengaliDigits } from "./studentId";

export const CASUAL_LEAVE_TOTAL = 20;

export const LEAVE_STATUS_LABELS = {
  pending_consent: "সম্মতির অপেক্ষায়",
  consent_given: "সম্মতি পাওয়া গেছে — জমা বাকি",
  pending_approval: "অনুমোদনের অপেক্ষায়",
  submitted: "জমা দেওয়া হয়েছে",
  approved: "অনুমোদিত",
  rejected: "বাতিল",
};

// অবস্থা সবসময় consentAt/submittedAt থেকে বের করা হয়, শুধু সংরক্ষিত
// status ঘর থেকে নয়। পুরনো/আটকে যাওয়া রেকর্ডে সম্মতির পর status
// "pending_approval" হয়ে থাকলেও submittedAt না থাকলে সেটি আসলে
// "সম্মতি পাওয়া গেছে — জমা বাকি": আবেদনকারী জমা দিতে পারবেন, Admin
// তখনো অনুমোদন করতে পারবেন না। এতে আবেদনকারী ও Admin — দুই পর্দাতেই
// একই অবস্থা দেখায়, ডেটা বদলানোর দরকার হয় না।
export const deriveLeaveStatus = (app = {}) => {
  if (app.status === "approved" || app.status === "rejected")
    return app.status;
  if (app.type === "student") return "pending_approval";
  if (app.consentAt && !app.submittedAt) return "consent_given";
  if (app.submittedAt)
    return app.type === "head" ? "submitted" : "pending_approval";
  if (!app.consentAt) return "pending_consent";
  return app.status || "pending_consent";
};

export const normalizeLeaveApplication = (app) =>
  app ? { ...app, status: deriveLeaveStatus(app) } : app;

// আবেদনকারীর ধরন — "সব দরখাস্ত"-এর "সব ধরন" ফিল্টারের ক্রম অনুযায়ী।
// পুরনো দরখাস্তে type head/teacher/student আছে; নতুনগুলোতে ভূমিকা
// (applicantRole) থেকেই type বসে: admin→head, বাকি ভূমিকা হুবহু।
export const LEAVE_TYPE_LABELS = {
  head: "প্রধান শিক্ষক",
  teacher: "সহকারী শিক্ষক",
  office_assistant: "অফিস সহকারী",
  caretaker: "দপ্তরী কাম নৈশপ্রহরী",
  peon: "পিয়ন",
  student: "শিক্ষার্থী",
  other: "অন্যান্য",
};

// যেসব ভূমিকার কর্মচারী প্রধান শিক্ষক বরাবর ছুটির দরখাস্ত দিতে পারবেন
// বিকল্প শিক্ষকের সম্মতি বাধ্যতামূলক। অভিভাবক/অপেক্ষমাণরা পারবেন না।
export const LEAVE_STAFF_ROLES = [
  "office_assistant",
  "caretaker",
  "peon",
  "other",
];

// ভূমিকা → দরখাস্তের ধরন
export const leaveTypeForRole = (role) =>
  role === "admin" ? "head" : LEAVE_TYPE_LABELS[role] ? role : "other";

const WORDS = [
  "শূন্য", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়",
  "দশ", "এগারো", "বারো", "তেরো", "চৌদ্দ", "পনেরো", "ষোলো", "সতেরো",
  "আঠারো", "ঊনিশ", "বিশ", "একুশ", "বাইশ", "তেইশ", "চব্বিশ", "পঁচিশ",
  "ছাব্বিশ", "সাতাশ", "আটাশ", "ঊনত্রিশ", "ত্রিশ", "একত্রিশ",
];

export const numberInWordsBn = (n) => {
  const num = Math.abs(Math.round(Number(n) || 0));
  if (num <= 31) return WORDS[num];
  const tens = ["", "", "", "ত্রিশ", "চল্লিশ", "পঞ্চাশ", "ষাট", "সত্তর", "আশি", "নব্বই"];
  const t = Math.floor(num / 10);
  const r = num % 10;
  if (num < 100) return r ? `${tens[t]}${WORDS[r]}` : tens[t];
  return toBengaliDigits(num);
};

// ২ (দুই) আকারে
export const daysLabelBn = (n) =>
  `${toBengaliDigits(n)} (${numberInWordsBn(n)})`;

const MONTHS = [
  "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
];

// ISO (YYYY-MM-DD) → ০১ জানুয়ারি, ২০২৭
export const formatDateLongBn = (iso) => {
  if (!iso) return "………………";
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "………………";
  return `${toBengaliDigits(String(d).padStart(2, "0"))} ${MONTHS[m - 1]}, ${toBengaliDigits(y)}`;
};

export const todayIsoDhaka = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());

// দুই তারিখের মাঝে মোট দিন (দুই প্রান্তসহ); ভুল হলে null
export const leaveDays = (from, to) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from || "") || !/^\d{4}-\d{2}-\d{2}$/.test(to || ""))
    return null;
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return null;
  return Math.round((b - a) / 86400000) + 1;
};

const WEEKDAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];

// দিন, তারিখ ও সময় বাংলায় (Asia/Dhaka): শুক্রবার, ০১-০১-২০২৭, সকাল ১০:১১
export const formatTimestampBn = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value || "";
  const weekdayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const hour24 = Number(get("hour")) % 24;
  const period =
    hour24 < 5 ? "রাত" : hour24 < 7 ? "ভোর" : hour24 < 12 ? "সকাল"
    : hour24 < 15 ? "দুপুর" : hour24 < 18 ? "বিকাল" : hour24 < 20 ? "সন্ধ্যা" : "রাত";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${WEEKDAYS[weekdayIndex] || ""}, ${toBengaliDigits(`${get("day")}-${get("month")}-${get("year")}`)}, ${period} ${toBengaliDigits(`${hour12}:${get("minute")}`)}`;
};
