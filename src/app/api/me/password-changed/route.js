import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session-role";
import { normalizePasswordDigits } from "@/lib/studentId";
import { userIdQueryValues } from "@/lib/identity-normalize";

export const dynamic = "force-dynamic";

// নিজের পাসওয়ার্ড বদল (সার্ভারে যাচাইসহ)। প্রথম লগইনে বাধ্যতামূলক
// বদলের ক্ষেত্রে অস্থায়ী/কমন পাসওয়ার্ড আবার দেওয়া যাবে না এবং
// সফল বদলের পরই mustChangePassword পতাকা সরবে — শুধু এই endpoint
// ডাকলেই পতাকা সরবে না, বর্তমান পাসওয়ার্ড মিলতেই হবে।
export async function POST(request) {
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json(
      { success: false, message: "আগে লগইন করুন।" },
      { status: 401 }
    );
  }
  const body = await request.json().catch(() => ({}));
  const currentRaw = String(body.currentPassword || "");
  const current = normalizePasswordDigits(currentRaw);
  const next = normalizePasswordDigits(body.newPassword || "");
  if (!currentRaw || !next) {
    return NextResponse.json(
      { success: false, message: "বর্তমান ও নতুন পাসওয়ার্ড দিন।" },
      { status: 400 }
    );
  }
  if (next.length < 8) {
    return NextResponse.json(
      { success: false, message: "নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।" },
      { status: 400 }
    );
  }
  if (next === current || next === currentRaw) {
    return NextResponse.json(
      {
        success: false,
        message:
          "নতুন পাসওয়ার্ড আগের পাসওয়ার্ডের মতোই দেওয়া যাবে না। নিজের আলাদা পাসওয়ার্ড দিন।",
      },
      { status: 400 }
    );
  }

  const { auth, authDb } = await import("@/lib/auth");
  const ids = userIdQueryValues([user.id]);
  const credential = await authDb.collection("account").findOne({
    userId: { $in: ids },
    providerId: "credential",
    password: { $exists: true, $ne: null },
  });
  if (!credential) {
    return NextResponse.json(
      {
        success: false,
        message:
          "এই অ্যাকাউন্টে পাসওয়ার্ড নেই। প্রধান শিক্ষকের সঙ্গে যোগাযোগ করুন।",
      },
      { status: 400 }
    );
  }

  const { hashPassword, verifyPassword } = await import("better-auth/crypto");
  // পাসওয়ার্ডের বাংলা সংখ্যা ইংরেজিতে বদলে যাচাই; পুরনো অ্যাকাউন্টে
  // বাংলা সংখ্যায় বসানো থাকলে মূল লেখাটাও চেষ্টা করা হয়।
  let ok = await verifyPassword({ hash: credential.password, password: current }).catch(() => false);
  if (!ok && current !== currentRaw) {
    ok = await verifyPassword({ hash: credential.password, password: currentRaw }).catch(() => false);
  }
  if (!ok) {
    return NextResponse.json(
      { success: false, message: "বর্তমান পাসওয়ার্ড সঠিক নয়।" },
      { status: 400 }
    );
  }

  const now = new Date();
  await authDb
    .collection("account")
    .updateOne(
      { _id: credential._id },
      { $set: { password: await hashPassword(next), updatedAt: now } }
    );
  // পতাকা সরানো — পুরনো রেকর্ডে _id ObjectId, id ঘর নাও থাকতে পারে
  await authDb
    .collection("user")
    .updateOne(
      { $or: [{ id: user.id }, { _id: { $in: ids } }] },
      { $set: { mustChangePassword: false, updatedAt: now } }
    );
  // অন্য সব সেশন বাতিল (কমন পাসওয়ার্ডে অন্য কেউ ঢুকে থাকলেও বের হয়ে যাবে)
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    const currentToken = session?.session?.token;
    await authDb.collection("session").deleteMany({
      userId: { $in: ids },
      ...(currentToken ? { token: { $ne: currentToken } } : {}),
    });
  } catch {}
  return NextResponse.json({
    success: true,
    message: "পাসওয়ার্ড বদলানো হয়েছে।",
  });
}
