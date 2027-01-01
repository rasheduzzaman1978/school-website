import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session-role";
import {
  getCurrentAcademicYear,
  setCurrentAcademicYear,
} from "@/lib/current-academic-year";

export const dynamic = "force-dynamic";

// বর্তমান শিক্ষাবর্ষ সবাই দেখতে পারবেন (শিক্ষার্থী সংখ্যা/ফলাফলের ডিফল্টের জন্য)
export async function GET() {
  const year = await getCurrentAcademicYear();
  return NextResponse.json({ success: true, year });
}

// শুধু Admin (প্রধান শিক্ষক) বদলাতে পারবেন — প্রমোশনের পর
export async function PUT(request) {
  const { error, user } = await requireRole(request, ["admin"]);
  if (error) return error;
  let body = {};
  try {
    body = await request.json();
  } catch {}
  const year = Number(
    String(body.year ?? "").replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d))
  );
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return NextResponse.json(
      { success: false, message: "সঠিক শিক্ষাবর্ষ দিন (যেমন: ২০২৬)।" },
      { status: 400 }
    );
  }
  await setCurrentAcademicYear(year, user?.name || "");
  return NextResponse.json({
    success: true,
    year,
    message: "বর্তমান শিক্ষাবর্ষ সংরক্ষণ হয়েছে।",
  });
}
