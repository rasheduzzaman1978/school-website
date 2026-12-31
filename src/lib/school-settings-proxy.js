import { NextResponse } from "next/server";

// বিদ্যালয়ের তথ্যের ব্যাকএন্ড প্রক্সি (শুধু সার্ভারে চলে)।
// - BetterAuth সেশন থাকলেই (লগইন করা ব্যবহারকারী) অনুরোধ ব্যাকএন্ডে যাবে।
// - ADMIN_API_KEY থাকলে x-admin-key হেডার সার্ভার থেকে যোগ হয়;
//   এই চাবি কখনো ব্রাউজারে পাঠানো হয় না।

const API_URL =
  process.env.SERVER_API_URL || "https://goyhatta-gps-server.onrender.com";

async function getSession(request) {
  try {
    const { auth } = await import("@/lib/auth");
    return await auth.api.getSession({ headers: request.headers });
  } catch (error) {
    console.error("School-settings session check failed:", error);
    return null;
  }
}

export async function proxySchoolSettings(request, backendPath) {
  const session = await getSession(request);
  if (!session?.user) {
    return NextResponse.json(
      {
        success: false,
        message: "এই তথ্য দেখতে বা পরিবর্তন করতে আগে লগইন করুন।",
      },
      { status: 401 }
    );
  }

  const url = new URL(request.url);
  const target = `${API_URL}${backendPath}${url.search}`;

  const headers = {};
  if (process.env.ADMIN_API_KEY) {
    headers["x-admin-key"] = process.env.ADMIN_API_KEY;
  }

  let body;
  if (!["GET", "HEAD"].includes(request.method)) {
    const text = await request.text();
    if (text) {
      body = text;
      headers["Content-Type"] = "application/json";
    }
  }

  let res;
  try {
    res = await fetch(target, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
    });
  } catch (error) {
    console.error("School-settings backend unreachable:", error);
    return NextResponse.json(
      {
        success: false,
        message:
          "সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না। সার্ভার ঘুমিয়ে থাকলে একটু পরে আবার চেষ্টা করুন।",
      },
      { status: 502 }
    );
  }

  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }

  if (!data) {
    return NextResponse.json(
      {
        success: false,
        message:
          res.status === 404
            ? "বিদ্যালয়ের তথ্যের সার্ভার এখনো চালু হয়নি বা তথ্য পাওয়া যায়নি।"
            : "সার্ভার থেকে সঠিক উত্তর পাওয়া যায়নি। একটু পরে আবার চেষ্টা করুন।",
      },
      { status: res.status === 404 ? 404 : 502 }
    );
  }

  return NextResponse.json(data, { status: res.status });
}
