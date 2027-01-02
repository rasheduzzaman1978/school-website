import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireRole } from "@/lib/session-role";
import { ensureSeeded } from "@/lib/teacher-profiles";
import { createNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

// Admin: শিক্ষকের অপেক্ষমাণ হালনাগাদ অনুমোদন বা বাতিল।
export async function POST(request) {
  const { user, error } = await requireRole(request, ["admin"]);
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const action = body.action === "approve" ? "approve" : body.action === "reject" ? "reject" : null;
  if (!action || !ObjectId.isValid(String(body.requestId || ""))) {
    return NextResponse.json({ success: false, message: "অনুরোধ ঠিকমতো পাওয়া যায়নি।" }, { status: 400 });
  }
  const { authDb } = await import("@/lib/auth");
  const reqCol = authDb.collection("teacher-profile-requests");
  const req = await reqCol.findOne({ _id: new ObjectId(String(body.requestId)), status: "pending" });
  if (!req) {
    return NextResponse.json({ success: false, message: "অপেক্ষমাণ অনুরোধটি পাওয়া যায়নি।" }, { status: 404 });
  }
  const now = new Date();
  if (action === "approve") {
    const col = await ensureSeeded(authDb);
    await col.updateOne(
      { teacherId: req.teacherId },
      { $set: {
          ...(req.updates || {}),
          lastUpdatedBy: req.submittedByName, lastUpdatedByRole: req.submittedByRole,
          lastUpdatedAt: now,
        } }
    );
  }
  await reqCol.updateOne(
    { _id: req._id },
    { $set: { status: action === "approve" ? "approved" : "rejected", decidedByName: user.name || "", decidedAt: now } }
  );
  await authDb.collection("teacher-profile-audit").insertOne({
    teacherId: req.teacherId, teacherName: req.teacherName,
    updatedByName: req.submittedByName, updatedByRole: req.submittedByRole,
    decidedByName: user.name || "", action,
    fields: req.fields || [], at: now, submittedAt: req.submittedAt,
  });
  // সিদ্ধান্তের নোটিফিকেশন সংশ্লিষ্ট শিক্ষককে (আইডি না থাকলে নামে খোঁজা)
  let targetUserId = req.submittedById || null;
  if (!targetUserId && req.submittedByName) {
    const u = await authDb.collection("user").findOne({ name: req.submittedByName });
    targetUserId = u ? String(u.id || u._id) : null;
  }
  await createNotification({
    type: "teacher-profile",
    title: action === "approve"
      ? "আপনার তথ্য/রুটিন হালনাগাদ অনুমোদিত হয়েছে"
      : "আপনার তথ্য/রুটিন হালনাগাদ বাতিল করা হয়েছে",
    body: req.teacherName || "",
    href: "/teacher-profile",
    userIds: targetUserId ? [targetUserId] : [],
    roles: targetUserId ? [] : ["teacher"],
    actorKey: `user:${user.id}`,
  });
  return NextResponse.json({
    success: true,
    message: action === "approve" ? "অনুমোদন হয়েছে — শিক্ষক পেজে নতুন তথ্য দেখা যাবে।" : "অনুরোধ বাতিল করা হয়েছে।",
  });
}
