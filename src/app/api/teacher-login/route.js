import { NextResponse } from "next/server";
import { normalizeMobile, isValidMobile } from "@/lib/mobile";
import { normalizePasswordDigits, toBengaliDigits } from "@/lib/studentId";
import {
  normalizeUserIdentity,
  mobileVariants,
  userIdQueryValues,
} from "@/lib/identity-normalize";

export const dynamic = "force-dynamic";

// সাধারণ rate limit: প্রতি IP থেকে মিনিটে সর্বোচ্চ ২০ বার
const hits = new Map();
const rateLimited = (ip) => {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 20;
};

const fail = (code, message, status = 401) =>
  NextResponse.json({ success: false, code, message }, { status });

// বিকল্প লগইন: পুরনো অ্যাকাউন্টে মোবাইল/পাসওয়ার্ড বাংলা সংখ্যায় থাকলেও
// বাংলা বা ইংরেজি—যেভাবেই লেখা হোক, মিলিয়ে লগইন হবে এবং তথ্য
// ইংরেজি সংখ্যায় হালনাগাদ হয়ে যাবে। একই মোবাইলে একাধিক পুরনো
// অ্যাকাউন্ট থাকলে সবগুলোই যাচাই হবে। ব্যর্থ হলে কারণ অনুযায়ী
// আলাদা বাংলা বার্তা যাবে, যাতে বোঝা যায় সমস্যাটা কোথায়।
export async function POST(request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) {
    return fail("rate_limited", "অনেকবার চেষ্টা করা হয়েছে। একটু পরে আবার চেষ্টা করুন।", 429);
  }
  const body = await request.json().catch(() => ({}));
  const identifier = String(body.identifier || "").trim();
  const rawPassword = String(body.password || "");
  if (!identifier || !rawPassword) {
    return fail("invalid", "মোবাইল নম্বর/ইমেইল বা পাসওয়ার্ড সঠিক নয়।");
  }
  const { auth, authDb } = await import("@/lib/auth");
  let candidates = [];
  if (identifier.includes("@")) {
    const email = identifier.toLowerCase();
    const variants = [...new Set([email, normalizePasswordDigits(email), toBengaliDigits(normalizePasswordDigits(email))])];
    candidates = await authDb.collection("user").find({ email: { $in: variants } }).toArray();
  } else if (isValidMobile(identifier)) {
    const variants = mobileVariants(identifier);
    candidates = await authDb.collection("user").find({
      $or: [
        { username: { $in: variants } },
        { mobile: { $in: variants } },
        { email: { $in: variants.map((v) => `${v}@teacher.goyhatta.local`) } },
      ],
    }).toArray();
  } else {
    return fail("invalid_identifier", "সঠিক ১১ ডিজিটের মোবাইল নম্বর অথবা ইমেইল লিখুন।");
  }
  if (!candidates.length) {
    return fail(
      "account_not_found",
      "এই মোবাইল নম্বরে কোনো অ্যাকাউন্ট পাওয়া যায়নি। নম্বরটি আবার দেখুন, অথবা প্রধান শিক্ষকের সঙ্গে যোগাযোগ করুন।"
    );
  }
  const normalized = normalizePasswordDigits(rawPassword);
  const pwVariants = [...new Set([normalized, rawPassword, toBengaliDigits(normalized)])];
  const { verifyPassword, hashPassword } = await import("better-auth/crypto");
  let sawCredential = false;
  let matchedUser = null;
  let matchedAccount = null;
  let matchedPw = null;
  for (const candidate of candidates) {
    const ids = [...new Set([candidate.id, String(candidate._id)].filter(Boolean).map(String))];
    const accounts = await authDb.collection("account").find({
      providerId: "credential",
      $or: [{ userId: { $in: userIdQueryValues(ids) } }, { accountId: { $in: ids } }],
    }).toArray();
    for (const account of accounts) {
      if (!account?.password) continue;
      sawCredential = true;
      for (const pw of pwVariants) {
        if (await verifyPassword({ hash: account.password, password: pw }).catch(() => false)) {
          matchedUser = candidate;
          matchedAccount = account;
          matchedPw = pw;
          break;
        }
      }
      if (matchedUser) break;
    }
    if (matchedUser) break;
  }
  if (!sawCredential) {
    return fail(
      "no_password",
      "এই অ্যাকাউন্টে পাসওয়ার্ড বসানো নেই। প্রধান শিক্ষককে ব্যবহারকারী ব্যবস্থাপনা থেকে পাসওয়ার্ড রিসেট করে দিতে বলুন।"
    );
  }
  if (!matchedUser) {
    return fail("password_mismatch", "পাসওয়ার্ড সঠিক নয়। পাসওয়ার্ডটি আবার দেখে লিখুন।");
  }
  if (matchedUser.disabled) {
    return fail(
      "disabled",
      "আপনার অ্যাকাউন্ট বন্ধ করা হয়েছে। প্রধান শিক্ষকের সঙ্গে যোগাযোগ করুন।",
      403
    );
  }
  // মাইগ্রেশন + মেরামত: মোবাইল/username ও পাসওয়ার্ড ইংরেজি সংখ্যায়,
  // account.userId ObjectId আকারে (Better Auth যেভাবে খোঁজে)
  const user = await normalizeUserIdentity(authDb, matchedUser);
  if (matchedPw !== normalized) {
    await authDb.collection("account").updateOne(
      { _id: matchedAccount._id },
      { $set: { password: await hashPassword(normalized), updatedAt: new Date() } }
    );
  }
  const mobile = normalizeMobile(user.username || user.mobile || "");
  const attempts = [];
  if (isValidMobile(mobile)) {
    attempts.push(() =>
      auth.api.signInUsername({
        body: { username: mobile, password: normalized },
        headers: request.headers,
        asResponse: true,
      })
    );
  }
  if (user.email) {
    attempts.push(() =>
      auth.api.signInEmail({
        body: { email: user.email, password: normalized },
        headers: request.headers,
        asResponse: true,
      })
    );
  }
  let res = null;
  for (const attempt of attempts) {
    res = await attempt().catch(() => null);
    if (res?.ok) break;
  }
  if (!res || !res.ok) {
    return fail(
      "session_failed",
      "পাসওয়ার্ড মিলেছে, কিন্তু লগইন সেশন তৈরি করা যায়নি। একটু পরে আবার চেষ্টা করুন; না হলে প্রধান শিক্ষককে জানান।",
      500
    );
  }
  const out = NextResponse.json({ success: true });
  const cookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get("set-cookie")].filter(Boolean);
  cookies.forEach((c) => out.headers.append("set-cookie", c));
  return out;
}
