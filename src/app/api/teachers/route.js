import { NextResponse } from "next/server";
import { getAllTeachers } from "@/lib/teacher-profiles";

export const dynamic = "force-dynamic";

// পাবলিক শিক্ষক তালিকা (শিক্ষক পেজের জন্য) — অডিট তথ্য যায় না।
export async function GET() {
  const { authDb } = await import("@/lib/auth");
  const teachers = await getAllTeachers(authDb);
  return NextResponse.json({
    success: true,
    teachers: teachers.map(({ lastUpdatedBy, lastUpdatedAt, ...rest }) => rest),
  });
}
