import { NextResponse } from "next/server";
import { normalizeMobile, isValidMobile } from "@/lib/mobile";
import { normalizePasswordDigits, toBengaliDigits } from "@/lib/studentId";
import { normalizeUserIdentity, mobileVariants } from "@/lib/identity-normalize";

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

// বিকল্প লগইন: পুরনো অ্যাকাউন্টে মোবাইল/পাসওয়ার্ড বাংলা সংখ্যায় থাকলেও
// বাংলা বা ইংরেজি—যেভাবেই লেখা হোক, মিলিয়ে লগইন হবে এবং তথ্য
// ইংরেজি সংখ্যায় হালনাগাদ হয়ে যাবে।
export async function POST(request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { success: false, message: "অনেকবার চেষ্টা করা হয়েছে। একটু পরে আবার চেষ্টা করুন।" },
      { status: 429 }
    );
  }
  const body = await request.json().catch(() => ({}));
  const identifier = String(body.identifier || "").trim();
  const rawPassword = String(body.password || "");
  if (!identifier || !rawPassword) {
    return NextResponse.json({ success: false, message: "মোবাইল নম্বর/ইমেইল বা পাসওয়ার্ড সঠিক নয়।" }, { status: 401 });
  }
  const { auth, authDb } = await import("@/lib/auth");
  let user = null;
  if (identifier.includes("@")) {
    const email = identifier.toLowerCase();
    const variants = [...new Set([email, normalizePasswordDigits(email), toBengaliDigits(normalizePasswordDigits(email))])];
    user = await authDb.collection("user").findOne({ email: { $in: variants } });
  } else if (isValidMobile(identifier)) {
    const variants = mobileVariants(identifier);
    user = await authDb.collection("user").findOne({
      $or: [
        { username: { $in: variants } },
        { mobile: { $in: variants } },
        { email: { $in: variants.map((v) => `${v}@teacher.goyhatta.local`) } },
      ],
    });
  }
  if (!user) {
    return NextResponse.json({ success: false, message: "মোবাইল নম্বর/ইমেইল বা পাসওয়ার্ড সঠিক নয়।" }, { status: 401 });
  }
  const userIds = [...new Set([user.id, String(user._id)].filter(Boolean))];
  const account = await authDb.collection("account").findOne({
    providerId: "credential",
    $or: [{ userId: { $in: userIds } }, { accountId: { $in: userIds } }],
  });
  if (!account?.password) {
    return NextResponse.json({ success: false, message: "মোবাইল নম্বর/ইমেইল বা পাসওয়ার্ড সঠিক নয়।" }, { status: 401 });
  }
  const normalized = normalizePasswordDigits(rawPassword);
  const variants = [...new Set([normalized, rawPassword, toBengaliDigits(normalized)])];
  const { verifyPassword, hashPassword } = await import("better-auth/crypto");
  let matched = null;
  for (const pw of variants) {
    if (await verifyPassword({ hash: account.password, password: pw }).catch(() => false)) {
      matched = pw;
      break;
    }
  }
  if (!matched) {
    return NextResponse.json({ success: false, message: "মোবাইল নম্বর/ইমেইল বা পাসওয়ার্ড সঠিক নয়।" }, { status: 401 });
  }
  // মাইগ্রেশন: মোবাইল/username ও পাসওয়ার্ড ইংরেজি সংখ্যায়
  user = await normalizeUserIdentity(authDb, user);
  if (matched !== normalized) {
    await authDb.collection("account").updateOne(
      { _id: account._id },
      { $set: { password: await hashPassword(normalized), updatedAt: new Date() } }
    );
  }
  const mobile = normalizeMobile(user.username || user.mobile || "");
  const signIn = isValidMobile(mobile)
    ? auth.api.signInUsername({
        body: { username: mobile, password: normalized },
        headers: request.headers,
        asResponse: true,
      })
    : auth.api.signInEmail({
        body: { email: user.email, password: normalized },
        headers: request.headers,
        asResponse: true,
      });
  let res = await signIn.catch(() => null);
  if ((!res || !res.ok) && user.email) {
    res = await auth.api.signInEmail({
      body: { email: user.email, password: normalized },
      headers: request.headers,
      asResponse: true,
    }).catch(() => null);
  }
  if (!res || !res.ok) {
    return NextResponse.json({ success: false, message: "মোবাইল নম্বর/ইমেইল বা পাসওয়ার্ড সঠিক নয়।" }, { status: 401 });
  }
  const out = NextResponse.json({ success: true });
  const cookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get("set-cookie")].filter(Boolean);
  cookies.forEach((c) => out.headers.append("set-cookie", c));
  return out;
}
