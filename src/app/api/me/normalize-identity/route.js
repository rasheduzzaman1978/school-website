import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session-role";
import { normalizeUserIdentity } from "@/lib/identity-normalize";
import { ObjectId } from "mongodb";

export const dynamic = "force-dynamic";

// লগইনের পর নিজের মোবাইল/username বাংলা সংখ্যায় থাকলে ইংরেজিতে বদলানো
export async function POST(request) {
  const sessionUser = await getSessionUser(request);
  if (!sessionUser) {
    return NextResponse.json({ success: false, message: "আগে লগইন করুন।" }, { status: 401 });
  }
  const { authDb } = await import("@/lib/auth");
  const or = [{ id: sessionUser.id }, { _id: sessionUser.id }, { email: sessionUser.email }];
  if (ObjectId.isValid(sessionUser.id)) or.push({ _id: new ObjectId(sessionUser.id) });
  const user = await authDb.collection("user").findOne({ $or: or });
  if (user) await normalizeUserIdentity(authDb, user);
  return NextResponse.json({ success: true });
}
