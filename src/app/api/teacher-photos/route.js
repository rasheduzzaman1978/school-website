import { NextResponse } from "next/server";
import { resolveRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

// প্রকাশ্য: শিক্ষক পেজের জন্য শুধু নাম + আপলোড করা ছবি।
// স্বাক্ষর, মোবাইল, ইমেইল এখানে কখনোই আসবে না।
export async function GET() {
  try {
    const { authDb } = await import("@/lib/auth");
    const users = await authDb.collection("user").find({}).toArray();
    const photos = users
      .filter(
        (u) =>
          ["admin", "teacher"].includes(resolveRole(u)) &&
          typeof u.image === "string" &&
          u.image.startsWith("data:image/")
      )
      .map((u) => ({ name: u.name, photo: u.image }));
    return NextResponse.json({ success: true, photos });
  } catch (error) {
    console.error("teacher-photos failed:", error);
    return NextResponse.json({ success: true, photos: [] });
  }
}
