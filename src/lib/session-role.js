import { NextResponse } from "next/server";
import { resolveRole } from "@/lib/roles";
import { verifyStudentToken, STUDENT_COOKIE } from "@/lib/student-pin-token";

// সার্ভারে সেশন + ভূমিকা যাচাই। roles তালিকায় না থাকলে 401/403।
export async function getSessionUser(request) {
  try {
    const { auth } = await import("@/lib/auth");
    const session = await auth.api.getSession({ headers: request.headers });
    return session?.user || null;
  } catch (error) {
    console.error("Session check failed:", error);
    return null;
  }
}

export async function requireRole(request, roles) {
  const user = await getSessionUser(request);
  if (!user) {
    return {
      error: NextResponse.json(
        { success: false, message: "আগে লগইন করুন।" },
        { status: 401 }
      ),
    };
  }
  const role = resolveRole(user);
  if (role === "disabled") {
    return {
      error: NextResponse.json(
        { success: false, message: "আপনার অ্যাকাউন্ট বন্ধ করা হয়েছে। প্রধান শিক্ষকের সঙ্গে যোগাযোগ করুন।" },
        { status: 403 }
      ),
    };
  }
  if (!roles.includes(role)) {
    return {
      error: NextResponse.json(
        { success: false, message: "এই কাজের অনুমতি আপনার নেই।" },
        { status: 403 }
      ),
    };
  }
  return { user, role };
}

// শিক্ষার্থীর পরিচয়: (ক) Admin-এর যুক্ত করা Google/ইমেইল অ্যাকাউন্ট
// (role=student + linkedStudentId), অথবা (খ) পিন লগইনের কুকি।
// দুই ক্ষেত্রেই শুধু ওই একজন শিক্ষার্থীর তথ্যই পাওয়া যাবে।
export async function getStudentIdentity(request, sessionUser) {
  const user =
    sessionUser === undefined ? await getSessionUser(request) : sessionUser;
  if (user && resolveRole(user) === "student" && user.linkedStudentId) {
    return {
      studentId: String(user.linkedStudentId),
      mustChange: false,
      viaAccount: true,
      user,
    };
  }
  const token = verifyStudentToken(request.cookies.get(STUDENT_COOKIE)?.value);
  if (token) {
    return {
      studentId: String(token.sub),
      mustChange: !!token.mustChange,
      viaAccount: false,
      user: null,
    };
  }
  return null;
}
