import { NextResponse } from "next/server";
import { normalizeStudentId } from "@/lib/studentId";

export const dynamic = "force-dynamic";

const API_URL =
  process.env.SERVER_API_URL || "https://goyhatta-gps-server.onrender.com";

// সাধারণ rate limit: প্রতি IP থেকে মিনিটে সর্বোচ্চ ২০ বার খোঁজা যাবে
const hits = new Map();
const rateLimited = (ip) => {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 20;
};

// শিক্ষার্থী লগইনের প্রথম ধাপ: আইডি মিললে শুধু নাম/শ্রেণি/শাখা/রোল
// (নিশ্চিতকরণের জন্য)। ছবি, অভিভাবকের তথ্য ইত্যাদি ব্যক্তিগত কিছু নয়।
export async function POST(request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { success: false, message: "অনেকবার চেষ্টা করা হয়েছে। একটু পরে আবার চেষ্টা করুন।" },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const studentId = normalizeStudentId(body?.studentId);
  if (!studentId) {
    return NextResponse.json(
      { success: false, message: "সঠিক শিক্ষার্থীর আইডি দিন।" },
      { status: 400 }
    );
  }

  let data = null;
  try {
    const res = await fetch(`${API_URL}/student-info/${studentId}`, {
      cache: "no-store",
    });
    if (res.ok) data = await res.json().catch(() => null);
  } catch {
    return NextResponse.json(
      { success: false, message: "সার্ভারে সংযোগ হচ্ছে না। একটু পরে আবার চেষ্টা করুন।" },
      { status: 502 }
    );
  }

  if (!data?.name) {
    return NextResponse.json(
      { success: false, message: "এই আইডিতে কোনো শিক্ষার্থী পাওয়া যায়নি। আইডিটি আবার দেখুন।" },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    student: {
      studentId,
      name: data.name,
      currentClass: data.currentClass || "",
      currentSection: data.currentSection || "",
      currentRoll: data.currentRoll ?? "",
    },
  });
}
