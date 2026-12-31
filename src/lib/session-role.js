import { NextResponse } from "next/server";
import { resolveRole } from "@/lib/roles";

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
