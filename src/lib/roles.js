// ব্যবহারকারীর ভূমিকা: admin (প্রধান শিক্ষক), teacher (সহকারী শিক্ষক),
// student (শিক্ষার্থী, পিন লগইন), pending (অনুমোদনের অপেক্ষায়)।
// পুরনো অ্যাকাউন্টে role ঘর নেই — সেটাই বিদ্যমান Admin অ্যাকাউন্ট,
// তাই role না থাকলে admin ধরা হয় (Admin যেন কখনো আটকে না যান)।
export const resolveRole = (user) => {
  if (!user) return null;
  if (user.disabled) return "disabled";
  // শিক্ষার্থী ভূমিকা শুধু নির্দিষ্ট শিক্ষার্থীর আইডির সঙ্গে যুক্ত থাকলেই
  // কার্যকর; যুক্ত না থাকলে অনুমোদনের অপেক্ষায় ধরা হয়।
  if (user.role === "student")
    return user.linkedStudentId ? "student" : "pending";
  return user.role || "admin";
};
export const isAdmin = (user) => resolveRole(user) === "admin";
export const isTeacherOrAdmin = (user) =>
  ["admin", "teacher"].includes(resolveRole(user));
export const ROLE_LABELS = {
  admin: "Admin (প্রধান শিক্ষক)",
  teacher: "সহকারী শিক্ষক",
  student: "শিক্ষার্থী",
  pending: "অনুমোদনের অপেক্ষায়",
  disabled: "বন্ধ করা হয়েছে",
};

// অনুমতি না থাকলে ভূমিকা অনুযায়ী বার্তা
export const permissionMessage = (currentRole, allowedRoles = []) => {
  if (!currentRole) return "এটা দেখতে লগইন করতে হবে";
  if (currentRole === "student")
    return "এটি Admin ও শিক্ষকবৃন্দের জন্য";
  if (
    currentRole === "teacher" &&
    allowedRoles.length === 1 &&
    allowedRoles[0] === "admin"
  )
    return "এটি শুধু Admin (প্রধান শিক্ষক)-এর জন্য";
  if (currentRole === "pending")
    return "আপনার অ্যাকাউন্টের অনুমতি এখনো চালু হয়নি";
  if (currentRole === "disabled") return "আপনার অ্যাকাউন্টটি বন্ধ আছে";
  return "এই পেজটি ব্যবহারের অনুমতি আপনার নেই";
};
