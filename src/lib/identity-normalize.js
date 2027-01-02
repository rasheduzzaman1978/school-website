import { normalizeMobile, isValidMobile } from "./mobile";
import { toBengaliDigits } from "./studentId";

// পুরনো অ্যাকাউন্টে মোবাইল/username বাংলা সংখ্যায় থাকলে ইংরেজি সংখ্যায়
// বদলে দেওয়া (মাইগ্রেশন)। অন্য কারো সঙ্গে সংঘর্ষ হলে ছোঁয়া হয় না।
// The Better Auth Mongo adapter reads _id as the user id. Teacher
// accounts inserted directly carried a separate id field, so
// account.userId never matched the user _id and sign-in could not
// find the credential account even with the correct password.
// Repair: _id is canonical; point account/session userId at it and
// drop the separate id field.
export async function repairAuthRecordShape(authDb, user) {
  if (!user?._id) return user;
  const canonicalId = String(user._id);
  const oldIds = [...new Set([user.id, canonicalId].filter(Boolean).map(String))];
  const accounts = await authDb.collection("account").find({
    $or: [
      { userId: { $in: oldIds } },
      { providerId: "credential", accountId: { $in: oldIds } },
    ],
  }).toArray();
  for (const account of accounts) {
    const set = { userId: canonicalId, updatedAt: new Date() };
    if (account.providerId === "credential") set.accountId = canonicalId;
    const update = { $set: set };
    if (account.id && String(account.id) !== String(account._id)) update.$unset = { id: "" };
    const needsRepair =
      String(account.userId) !== canonicalId ||
      (account.providerId === "credential" && String(account.accountId) !== canonicalId) ||
      update.$unset;
    if (needsRepair) await authDb.collection("account").updateOne({ _id: account._id }, update);
  }
  if (oldIds.length > 1) {
    await authDb.collection("session").updateMany(
      { userId: { $in: oldIds } }, { $set: { userId: canonicalId } });
  }
  if (user.id && String(user.id) !== canonicalId) {
    await authDb.collection("user").updateOne(
      { _id: user._id }, { $unset: { id: "" }, $set: { updatedAt: new Date() } });
    const { id: _removed, ...rest } = user;
    return { ...rest, id: canonicalId };
  }
  return { ...user, id: canonicalId };
}

export async function normalizeUserIdentity(authDb, rawUser) {
  if (!rawUser) return rawUser;
  const user = await repairAuthRecordShape(authDb, rawUser);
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
