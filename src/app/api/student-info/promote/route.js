import { NextResponse } from "next/server";
import { proxyStudentInfo } from "@/lib/student-info-proxy";
import {
  isPromotionEnabled,
  PROMOTION_LOCKED_MESSAGE,
} from "@/lib/promotion-settings";

export const dynamic = "force-dynamic";

// প্রমোশন সুইচ বন্ধ থাকলে সার্ভার থেকেই প্রমোশন লেখা বন্ধ।
// (একজন শিক্ষার্থীর শ্রেণি/রোল সম্পাদনা আগের মতোই চলবে।)
export async function POST(request) {
  if (!(await isPromotionEnabled())) {
    return NextResponse.json(
      { success: false, message: `🔒 ${PROMOTION_LOCKED_MESSAGE}` },
      { status: 403 }
    );
  }
  return proxyStudentInfo(request, "/student-info/promote", {
    roles: ["admin"],
  });
}
