import { NextResponse } from "next/server";
import { verifyStudentToken, STUDENT_COOKIE } from "@/lib/student-pin-token";

export const dynamic = "force-dynamic";
const API_URL =
  process.env.SERVER_API_URL || "https://goyhatta-gps-server.onrender.com";

// নিজের পিন বদলানো (কুকির শিক্ষার্থীই কেবল নিজেরটা বদলাতে পারবে)
export async function POST(request) {
  const student = verifyStudentToken(request.cookies.get(STUDENT_COOKIE)?.value);
  if (!student) {
    return NextResponse.json(
      { success: false, message: "আগে শিক্ষার্থী হিসেবে লগইন করুন।" },
      { status: 401 }
    );
  }
  const body = await request.json().catch(() => ({}));
  const res = await fetch(`${API_URL}/student-pin/change`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.ADMIN_API_KEY
        ? { "x-admin-key": process.env.ADMIN_API_KEY }
        : {}),
    },
    body: JSON.stringify({
      studentId: student.sub,
      currentPin: body.currentPin,
      newPin: body.newPin,
    }),
    cache: "no-store",
  }).catch(() => null);
  if (!res) {
    return NextResponse.json(
      { success: false, message: "সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না।" },
      { status: 502 }
    );
  }
  const data = await res.json().catch(() => null);
  return NextResponse.json(
    data || { success: false, message: "পিন বদলানো যায়নি।" },
    { status: res.status }
  );
}
