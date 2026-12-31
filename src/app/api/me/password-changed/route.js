import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session-role";

export const dynamic = "force-dynamic";

// প্রথম লগইনে পাসওয়ার্ড বদলের পর পতাকা সরানো (শুধু নিজের অ্যাকাউন্ট)
export async function POST(request) {
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "আগে লগইন করুন।" }, { status: 401 });
  }
  const { authDb } = await import("@/lib/auth");
  await authDb
    .collection("user")
    .updateOne(
      { $or: [{ id: user.id }, { _id: user.id }] },
      { $set: { mustChangePassword: false, updatedAt: new Date() } }
    );
  return NextResponse.json({ success: true });
}
