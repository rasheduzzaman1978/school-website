import { NextResponse } from "next/server";
import { getSessionUser, getStudentIdentity } from "@/lib/session-role";
import { resolveRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

// বর্তমান ব্যবহারকারী: শিক্ষক/Admin/যুক্ত শিক্ষার্থী সেশন অথবা পিন কুকি
export async function GET(request) {
  const user = await getSessionUser(request);
  if (user) {
    const role = resolveRole(user);
    return NextResponse.json({
      success: true,
      user: { id: user.id, name: user.name, email: user.email, mobile: user.mobile || user.username || "" },
      mustChangePassword: !!user.mustChangePassword,
      role,
      // Admin-এর যুক্ত করা শিক্ষার্থী অ্যাকাউন্ট হলে শিক্ষার্থীর আইডি
      ...(role === "student"
        ? { studentId: String(user.linkedStudentId), viaAccount: true }
        : {}),
    });
  }
  const student = await getStudentIdentity(request, null);
  if (student) {
    return NextResponse.json({
      success: true,
      role: "student",
      studentId: student.studentId,
      mustChange: student.mustChange,
      viaAccount: false,
    });
  }
  return NextResponse.json({ success: false, role: null }, { status: 401 });
}
