import { NextResponse } from "next/server";
import { getStudentIdentity } from "@/lib/session-role";
import { getStudentDashboardData } from "@/lib/student-dashboard-data";

export const dynamic = "force-dynamic";

// শিক্ষার্থীর নিজের তথ্য ও ফলাফল — কুকির আইডির বাইরে কিছুই নয়,
// অভিভাবকের মোবাইল/গ্রাম/জন্মতারিখ এখানে আসে না।
export async function GET(request) {
  // পিন লগইন অথবা Admin-এর যুক্ত করা Google/ইমেইল শিক্ষার্থী অ্যাকাউন্ট
  const student = await getStudentIdentity(request);
  if (!student) {
    return NextResponse.json(
      { success: false, message: "আগে শিক্ষার্থী হিসেবে লগইন করুন।" },
      { status: 401 }
    );
  }
  try {
    const data = await getStudentDashboardData(student.studentId);
    return NextResponse.json({
      success: true,
      studentId: student.studentId,
      mustChange: !!student.mustChange,
      viaAccount: !!student.viaAccount,
      profile: data?.profile || null,
      results: data?.results || [],
      publishNotices: data?.publishNotices || [],
      attendance: data?.attendance || null,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।" },
      { status: 502 }
    );
  }
}
