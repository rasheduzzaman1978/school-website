import { normalizeMobile, isValidMobile } from "./mobile";
import { toBengaliDigits } from "./studentId";

// পুরনো অ্যাকাউন্টে মোবাইল/username বাংলা সংখ্যায় থাকলে ইংরেজি সংখ্যায়
// বদলে দেওয়া (মাইগ্রেশন)। অন্য কারো সঙ্গে সংঘর্ষ হলে ছোঁয়া হয় না।
export async function normalizeUserIdentity(authDb, user) {
  if (!user) return user;
  const internalEmail = String(user.email || "").endsWith("@teacher.goyhatta.local")
    ? String(user.email).split("@")[0]
    : "";
  const candidate = [user.username, user.mobile, internalEmail].find(
    (v) => v && isValidMobile(v)
  );
  if (!candidate) return user;
  const mobile = normalizeMobile(candidate);
  const email = internalEmail ? `${mobile}@teacher.goyhatta.local` : user.email;
  if (
    user.username === mobile &&
    user.mobile === mobile &&
    user.displayUsername === mobile &&
    user.email === email
  )
    return user;
  const conflict = await authDb.collection("user").findOne({
    _id: { $ne: user._id },
    $or: [{ username: mobile }, { mobile }, { email }],
  });
  if (conflict) return user;
  const updates = {
    username: mobile,
    displayUsername: mobile,
    mobile,
    email,
    updatedAt: new Date(),
  };
  await authDb.collection("user").updateOne({ _id: user._id }, { $set: updates });
  return { ...user, ...updates };
}

export const mobileVariants = (value) => {
  const mobile = normalizeMobile(value);
  if (!isValidMobile(mobile)) return [];
  const forms = [mobile, `880${mobile.slice(1)}`, `+880${mobile.slice(1)}`];
  return [...new Set([...forms, ...forms.map(toBengaliDigits)])];
};
