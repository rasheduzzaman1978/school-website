// অডিট তথ্য বাংলায় দেখানো: কে (নাম+ভূমিকা), কবে, কখন (Asia/Dhaka)
export const ROLE_BN = { admin: "Admin (প্রধান শিক্ষক)", teacher: "সহকারী শিক্ষক" };
export function formatAuditDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const date = new Intl.DateTimeFormat("bn-BD", { timeZone: "Asia/Dhaka", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("bn-BD", { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit", hour12: true }).format(d);
  return `${date}, ${time}`;
}
export function lastUpdatedText(doc) {
  const by = doc?.lastUpdatedBy;
  if (!by?.name) return null;
  const role = ROLE_BN[by.role] ? ` (${ROLE_BN[by.role]})` : "";
  const when = formatAuditDateTime(doc.lastUpdatedAt);
  return `শেষ হালনাগাদ: ${by.name}${role}${when ? ` — ${when}` : ""}`;
}
