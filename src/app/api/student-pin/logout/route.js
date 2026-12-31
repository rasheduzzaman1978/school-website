import { NextResponse } from "next/server";
import { STUDENT_COOKIE } from "@/lib/student-pin-token";
export const dynamic = "force-dynamic";
export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(STUDENT_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}
