// ব্যবহারকারীর ভূমিকা। পুরনো অ্যাকাউন্টে role ঘর নেই — সেটাই বিদ্যমান
// প্রধান শিক্ষক (Admin) অ্যাকাউন্ট, তাই role না থাকলে admin ধরা হয়
// (Admin যেন কখনো আটকে না যান)। অজানা role থাকলে pending ধরা হয়।
export const ROLE_OPTIONS = [
  { value: "admin", label: "প্রধান শিক্ষক (Admin)" },
  { value: "teacher", label: "সহকারী শিক্ষক" },
  { value: "office_assistant", label: "অফিস সহকারী" },
  { value: "caretaker", label: "দপ্তরী কাম নৈশপ্রহরী" },
  { value: "peon", label: "পিয়ন" },
  { value: "student", label: "শিক্ষার্থী" },
  { value: "guardian", label: "অভিভাবক" },
  { value: "other", label: "অন্যান্য" },
  { value: "pending", label: "অনুমোদনের অপেক্ষায়" },
];
export const ALL_ROLES = ROLE_OPTIONS.map((o) => o.value);
// অফিস সহকারী/দপ্তরী/পিয়ন/অভিভাবক/অন্যান্য: সাধারণ অনুমতি মাত্র
// (ড্যাশবোর্ড, নিজের প্রোফাইল, নোটিশ) — শিক্ষক/Admin-এর ক্ষমতা নয়।
export const GENERAL_ROLES = ["office_assistant", "caretaker", "peon", "guardian", "other"];
export const resolveRole = (user) => {
  if (!user) return null;
  if (user.disabled) return "disabled";
  if (!user.role) return "admin";
  if (user.role === "student")
    return user.linkedStudentId ? "student" : "pending";
  return ALL_ROLES.includes(user.role) ? user.role : "pending";
};
export const isAdmin = (user) => resolveRole(user) === "admin";
export const isTeacherOrAdmin = (user) =>
  ["admin", "teacher"].includes(resolveRole(user));
export const isGeneralRole = (role) => GENERAL_ROLES.includes(role);
export const ROLE_LABELS = {
  ...Object.fromEntries(ROLE_OPTIONS.map((o) => [o.value, o.label])),
  disabled: "বন্ধ করা হয়েছে",
};
export const permissionMessage = (currentRole, allowedRoles = []) => {
  if (!currentRole) return "এটা দেখতে লগইন করতে হবে";
  if (currentRole === "student" || isGeneralRole(currentRole))
    return "এটি Admin ও শিক্ষকবৃন্দের জন্য";
  if (
    currentRole === "teacher" &&
    allowedRoles.length === 1 &&
    allowedRoles[0] === "admin"
  )
    return "এটি শুধু প্রধান শিক্ষক (Admin)-এর জন্য";
  if (currentRole === "pending")
    return "আপনার অ্যাকাউন্টের অনুমতি এখনো চালু হয়নি";
  if (currentRole === "disabled") return "আপনার অ্যাকাউন্টটি বন্ধ আছে";
  return "এই পেজটি ব্যবহারের অনুমতি আপনার নেই";
};
