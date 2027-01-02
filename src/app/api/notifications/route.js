import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import {
  audienceFilter,
  getViewer,
  notificationsCollection,
  syncNoticeNotifications,
} from "@/lib/notifications";

export const dynamic = "force-dynamic";

const unauthorized = () =>
  NextResponse.json(
    { success: false, message: "আগে লগইন করুন।" },
    { status: 401 }
  );

// ঘণ্টার তালিকা: শুধু নিজের অনুমতির নোটিফিকেশন, নতুন আগে।
export async function GET(request) {
  const viewer = await getViewer(request);
  if (!viewer) return unauthorized();
  await syncNoticeNotifications();
  const col = await notificationsCollection();
  const filter = { ...audienceFilter(viewer), dismissedBy: { $ne: viewer.key } };
  const docs = await col
    .find(filter)
    .sort({ createdAt: -1 })
    .limit(50)
    .toArray();
  const unreadCount = await col.countDocuments({
    ...filter,
    readBy: { $ne: viewer.key },
  });
  return NextResponse.json({
    success: true,
    unreadCount,
    notifications: docs.map((d) => ({
      id: String(d._id),
      type: d.type,
      title: d.title,
      body: d.body || "",
      href: d.href || "/",
      createdAt: d.createdAt,
      read: (d.readBy || []).includes(viewer.key),
    })),
  });
}

// পড়া হিসেবে চিহ্নিত: একটা (id) অথবা সব (action: "read-all")।
export async function POST(request) {
  const viewer = await getViewer(request);
  if (!viewer) return unauthorized();
  const body = await request.json().catch(() => ({}));
  const col = await notificationsCollection();
  const filter = { ...audienceFilter(viewer), dismissedBy: { $ne: viewer.key } };
  if (body.action === "read-all") {
    await col.updateMany(
      { ...filter, readBy: { $ne: viewer.key } },
      { $addToSet: { readBy: viewer.key } }
    );
    return NextResponse.json({ success: true, unreadCount: 0 });
  }
  if (!ObjectId.isValid(String(body.id || ""))) {
    return NextResponse.json(
      { success: false, message: "নোটিফিকেশন পাওয়া যায়নি।" },
      { status: 400 }
    );
  }
  // কেটে দেওয়া (dismiss): শুধু নিজের তালিকা থেকে যাবে, অন্যেরটা থাকবে
  const field = body.action === "dismiss" ? "dismissedBy" : "readBy";
  await col.updateOne(
    { _id: new ObjectId(String(body.id)), ...filter },
    { $addToSet: { [field]: viewer.key } }
  );
  const unreadCount = await col.countDocuments({
    ...filter,
    readBy: { $ne: viewer.key },
  });
  return NextResponse.json({ success: true, unreadCount });
}
