import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session-role";
import {
  isPromotionEnabled,
  setPromotionEnabled,
  PROMOTION_LOCKED_MESSAGE,
} from "@/lib/promotion-settings";

export const dynamic = "force-dynamic";

// প্রমোশন সুইচের অবস্থা (Admin/শিক্ষক দেখতে পারবেন)
export async function GET(request) {
  const { error } = await requireRole(request, ["admin", "teacher"]);
  if (error) return error;
  const enabled = await isPromotionEnabled();
  return NextResponse.json({
    success: true,
    enabled,
    message: enabled ? "" : PROMOTION_LOCKED_MESSAGE,
  });
}

// শুধু Admin (প্রধান শিক্ষক) চালু/বন্ধ করতে পারবেন
export async function PUT(request) {
  const { error, user } = await requireRole(request, ["admin"]);
  if (error) return error;
  let body = {};
  try {
    body = await request.json();
  } catch {}
  if (typeof body.enabled !== "boolean") {
    return NextResponse.json(
      { success: false, message: "enabled true/false দিতে হবে।" },
      { status: 400 }
    );
  }
  const enabled = await setPromotionEnabled(body.enabled, user?.name || "");
  return NextResponse.json({
    success: true,
    enabled,
    message: enabled
      ? "প্রমোশন চালু করা হয়েছে।"
      : "প্রমোশন বন্ধ করা হয়েছে।",
  });
}
