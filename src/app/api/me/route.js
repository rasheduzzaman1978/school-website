import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session-role";
import { resolveRole } from "@/lib/roles";
import { verifyStudentToken, STUDENT_COOKIE } from "@/lib/student-pin-token";

export const dynamic = "force-dynamic";

// বর্তমান ব্যবহারকারী: শিক্ষক/Admin সেশন অথবা শিক্ষার্থীর পিন কুকি
export async function GET(request) {
  const user = await getSessionUser(request);
  if (user) {
    return NextResponse.json({
      success: true,
      user: { id: user.id, name: user.name, email: user.email, mobile: user.mobile || user.username || "" },
      mustChangePassword: !!user.mustChangePassword,
      role: resolveRole(user),
    });
  }
  const token = request.cookies.get(STUDENT_COOKIE)?.value;
  const student = verifyStudentToken(token);
  if (student) {
    return NextResponse.json({
      success: true,
      role: "student",
      studentId: student.sub,
      mustChange: !!student.mustChange,
    });
  }
  return NextResponse.json({ success: false, role: null }, { status: 401 });
}
