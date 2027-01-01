import { NextResponse } from "next/server";
import { getSessionUser, requireRole } from "@/lib/session-role";
import { resolveRole } from "@/lib/roles";
import { verifyStudentToken, STUDENT_COOKIE } from "@/lib/student-pin-token";

export const dynamic = "force-dynamic";

const API_URL =
  process.env.SERVER_API_URL || "https://goyhatta-gps-server.onrender.com";
const ACTIVE_MS = 2 * 60 * 1000; // ২ মিনিটের মধ্যে দেখা গেলে অনলাইন

// উপস্থিতি heartbeat — লগইন করা শিক্ষক/Admin/শিক্ষার্থী প্রতি ৩০ সেকেন্ডে পিং করে
export async function POST(request) {
  const user = await getSessionUser(request);
  const student = user
    ? null
    : verifyStudentToken(request.cookies.get(STUDENT_COOKIE)?.value);
  if (!user && !student) {
    return NextResponse.json({ success: false }, { status: 401 });
  }
  const { authDb } = await import("@/lib/auth");
  const col = authDb.collection("presence");
  const now = new Date();

  if (user) {
    await col.updateOne(
      { _id: `user:${user.id}` },
      {
        $set: {
          userId: user.id,
          name: user.name || "",
          role: resolveRole(user),
          ...(resolveRole(user) === "student"
            ? { studentId: String(user.linkedStudentId), detail: `আইডি ${user.linkedStudentId}` }
            : {}),
          lastSeen: now,
        },
      },
      { upsert: true }
    );
    return NextResponse.json({ success: true });
  }

  const key = `student:${student.sub}`;
  const existing = await col.findOne({ _id: key });
  let name = existing?.name || "";
  let detail = existing?.detail || "";
  if (!name) {
    try {
      const res = await fetch(
        `${API_URL}/student-info/${encodeURIComponent(student.sub)}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => null);
      const raw = data?.student || data?.data || data;
      if (raw?.name) {
        name = raw.name;
        detail = [raw.currentClass && `${raw.currentClass} শ্রেণি`, raw.currentSection && `শাখা ${raw.currentSection}`, raw.currentRoll && `রোল ${raw.currentRoll}`]
          .filter(Boolean)
          .join(" · ");
      }
    } catch {}
  }
  await col.updateOne(
    { _id: key },
    {
      $set: {
        userId: key,
        studentId: student.sub,
        name: name || `শিক্ষার্থী (${student.sub})`,
        detail,
        role: "student",
        lastSeen: now,
      },
    },
    { upsert: true }
  );
  return NextResponse.json({ success: true });
}

// এখন কারা অনলাইনে — শুধু Admin দেখতে পারবেন
export async function GET(request) {
  const { error } = await requireRole(request, ["admin"]);
  if (error) return error;
  const { authDb } = await import("@/lib/auth");
  const since = new Date(Date.now() - ACTIVE_MS);
  const active = await authDb
    .collection("presence")
    .find({ lastSeen: { $gte: since } })
    .sort({ lastSeen: -1 })
    .toArray();
  return NextResponse.json({
    success: true,
    count: active.length,
    online: active.map((p) => ({
      id: p.userId,
      name: p.name,
      role: p.role,
      detail: p.detail || "",
      studentId: p.studentId || null,
      lastSeen: p.lastSeen,
    })),
  });
}
