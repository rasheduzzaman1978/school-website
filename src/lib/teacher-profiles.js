// শিক্ষক তথ্য ও রুটিন — ডাটাবেজে সংরক্ষিত, seed থেকে প্রথমবার তৈরি হয়।
// শিক্ষক পেজ ডাটাবেজ থেকে পড়ে; ডাটাবেজ না পেলে seed তালিকাই দেখায়।
import { teachers as seedTeachers, periods as seedPeriods } from "@/data/teachers";

export const TEACHER_FIELDS = [
  "qualification", "subjects", "trainingSubjects", "experience",
  "phone", "email", "bio", "birthDate", "firstJoining",
  "currentPostJoining", "schoolJoining", "retirementDate",
];
export const ADMIN_ONLY_FIELDS = ["name", "designation"];
export const ROUTINE_DAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার"];

const seedDoc = (t) => ({
  teacherId: t.id,
  slug: t.slug || String(t.id),
  name: t.name, designation: t.designation,
  qualification: t.qualification || "", subjects: t.subjects || "",
  trainingSubjects: t.trainingSubjects || "", experience: t.experience || "",
  phone: t.phone || "", email: t.email || "", image: t.image || "",
  bio: t.bio || "", birthDate: t.birthDate || "",
  firstJoining: t.firstJoining || "", currentPostJoining: t.currentPostJoining || "",
  schoolJoining: t.schoolJoining || "", retirementDate: t.retirementDate || "",
  routine: Array.isArray(t.routine) ? t.routine : [],
  periodTimes: seedPeriods.map((p) => p.time),
});

export async function ensureSeeded(db) {
  const col = db.collection("teacher-profiles");
  for (const t of seedTeachers) {
    await col.updateOne(
      { teacherId: t.id },
      { $setOnInsert: { ...seedDoc(t), seededAt: new Date() } },
      { upsert: true }
    );
  }
  return col;
}

const toPublic = (doc, seed) => {
  const base = seedDoc(seed);
  const merged = { ...base };
  for (const k of Object.keys(base)) {
    if (doc && doc[k] !== undefined && doc[k] !== null) merged[k] = doc[k];
  }
  return {
    id: seed.id, slug: merged.slug, name: merged.name,
    designation: merged.designation, qualification: merged.qualification,
    subjects: merged.subjects, trainingSubjects: merged.trainingSubjects,
    experience: merged.experience, phone: merged.phone, email: merged.email,
    image: merged.image, bio: merged.bio, birthDate: merged.birthDate,
    firstJoining: merged.firstJoining, currentPostJoining: merged.currentPostJoining,
    schoolJoining: merged.schoolJoining, retirementDate: merged.retirementDate,
    routine: merged.routine || [], periodTimes: merged.periodTimes || base.periodTimes,
    lastUpdatedBy: doc?.lastUpdatedBy || null,
    lastUpdatedAt: doc?.lastUpdatedAt || null,
  };
};

export async function getAllTeachers(db) {
  try {
    const col = await ensureSeeded(db);
    const docs = await col.find({}).toArray();
    const byId = new Map(docs.map((d) => [d.teacherId, d]));
    return seedTeachers.map((seed) => toPublic(byId.get(seed.id), seed));
  } catch (e) {
    console.error("teacher-profiles read failed, seed fallback:", e);
    return seedTeachers.map((seed) => toPublic(null, seed));
  }
}

const normalizeName = (name) =>
  String(name || "")
    .replace(/[।.,]/g, " ")
    .replace(/^(মোঃ|মোছাঃ|মোসাঃ|মোহাম্মদ|মোসাম্মৎ)\s+/u, "")
    .replace(/\s+/g, " ").trim().toLowerCase();

const digitsOnly = (v) => {
  const bn = "০১২৩৪৫৬৭৮৯";
  return String(v || "").replace(/[০-৯]/g, (c) => bn.indexOf(c)).replace(/\D/g, "");
};

// অ্যাকাউন্টের নাম বা মোবাইল মিললেই ওই শিক্ষকের নিজের তথ্য ধরা হবে।
export function matchOwnTeacher(teachers, user) {
  if (!user) return null;
  const userName = normalizeName(user.name);
  const userMobile = digitsOnly(user.mobile || user.username || "");
  return (
    teachers.find((t) => t.id !== 1 && userName && normalizeName(t.name) === userName) ||
    teachers.find(
      (t) => t.id !== 1 && userMobile.length === 11 && digitsOnly(t.phone) === userMobile
    ) ||
    null
  );
}
