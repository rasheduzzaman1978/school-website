import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session-role";
import { normalizeStudentId, normalizeDigits } from "@/lib/studentId";
import { classLabel } from "@/lib/classes";
import { isValidMobile, normalizeMobile, MOBILE_ERROR_MESSAGE } from "@/lib/mobile";
import {
  getStudentDashboardData,
  searchStudentsForPreview,
} from "@/lib/student-dashboard-data";

export const dynamic = "force-dynamic";

// Admin প্রিভিউ: শিক্ষার্থীর ড্যাশবোর্ড যেমন দেখায় তেমনই দেখা।
// শুধু Admin — শিক্ষক/শিক্ষার্থী/দর্শনার্থী নয়।
// ?studentId=২৬১ → ওই শিক্ষার্থীর ড্যাশবোর্ডের তথ্য
// ?q=নাম&class=&section=&roll= → খোঁজার তালিকা (নিরাপদ ক্ষেত্র মাত্র)
export async function GET(request) {
  const { error } = await requireRole(request, ["admin"]);
  if (error) return error;

  const url = new URL(request.url);
  const rawId = url.searchParams.get("studentId");

  try {
    if (rawId) {
      const studentId = normalizeStudentId(rawId);
      if (!studentId) {
        return NextResponse.json(
          { success: false, message: "সঠিক শিক্ষার্থী আইডি দিন (যেমন: ২৬১ বা ২০২৬০০০১)।" },
          { status: 400 }
        );
      }
      const data = await getStudentDashboardData(studentId);
      if (!data) {
        return NextResponse.json(
          { success: false, message: "এই আইডির কোনো শিক্ষার্থী পাওয়া যায়নি।" },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, studentId, ...data });
    }

    const rawMobile = url.searchParams.get("mobile") || "";
    if (rawMobile && !isValidMobile(rawMobile)) {
      return NextResponse.json(
        { success: false, message: MOBILE_ERROR_MESSAGE },
        { status: 400 }
      );
    }
    const students = await searchStudentsForPreview({
      mobile: rawMobile ? normalizeMobile(rawMobile) : "",
      q: url.searchParams.get("q") || "",
      className: classLabel(url.searchParams.get("class") || ""),
      section: (url.searchParams.get("section") || "").trim(),
      roll: normalizeDigits(url.searchParams.get("roll") || "").replace(/\D/g, ""),
    });
    return NextResponse.json({ success: true, students });
  } catch {
    return NextResponse.json(
      { success: false, message: "সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।" },
      { status: 502 }
    );
  }
}
