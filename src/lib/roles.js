// ব্যবহারকারীর ভূমিকা: admin (প্রধান শিক্ষক), teacher (সহকারী শিক্ষক),
// student (শিক্ষার্থী, পিন লগইন), pending (অনুমোদনের অপেক্ষায়)।
// পুরনো অ্যাকাউন্টে role ঘর নেই — সেটাই বিদ্যমান Admin অ্যাকাউন্ট,
// তাই role না থাকলে admin ধরা হয় (Admin যেন কখনো আটকে না যান)।
export const resolveRole = (user) => {
  if (!user) return null;
  if (user.disabled) return "disabled";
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
