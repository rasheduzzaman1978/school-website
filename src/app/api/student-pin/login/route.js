import { NextResponse } from "next/server";
import { STUDENT_COOKIE } from "@/lib/student-pin-token";

export const dynamic = "force-dynamic";
const API_URL =
  process.env.SERVER_API_URL || "https://goyhatta-gps-server.onrender.com";

// শিক্ষার্থীর আইডি + ৬ ডিজিট পিন লগইন; টোকেন httpOnly কুকিতে থাকে
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  let res;
  try {
    res = await fetch(`${API_URL}/student-pin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId: body.studentId, pin: body.pin }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।" },
      { status: 502 }
    );
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.token) {
    return NextResponse.json(
      { success: false, message: data?.message || "আইডি বা পিন সঠিক নয়।" },
      { status: res.status || 401 }
    );
  }
  const response = NextResponse.json({
    success: true,
    studentId: data.studentId,
    mustChange: !!data.mustChange,
    message: "লগইন সফল হয়েছে।",
  });
  response.cookies.set(STUDENT_COOKIE, data.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
