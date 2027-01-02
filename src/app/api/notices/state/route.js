import { NextResponse } from "next/server";
import { getViewer } from "@/lib/notifications";

export const dynamic = "force-dynamic";

// নোটিশের অবস্থা: প্রতি ব্যবহারকারীর পড়া/কেটে দেওয়া তালিকা,
// আর Admin-এর আর্কাইভ করা নোটিশের তালিকা (সবার জন্য লুকানো)।
async function stateCollection() {
  const { authDb } = await import("@/lib/auth");
  return authDb.collection("notice-user-state");
}

const ARCHIVED_DOC = "__archived__";

export async function GET(request) {
  const col = await stateCollection();
  const archivedDoc = await col.findOne({ _id: ARCHIVED_DOC });
  const archivedIds = archivedDoc?.archivedIds || [];
  const viewer = await getViewer(request);
  if (!viewer) {
    return NextResponse.json({
      success: true,
      loggedIn: false,
      role: null,
      readIds: [],
      dismissedIds: [],
      archivedIds,
    });
  }
  const mine = await col.findOne({ _id: viewer.key });
  return NextResponse.json({
    success: true,
    loggedIn: true,
    role: viewer.role,
    readIds: mine?.readIds || [],
    dismissedIds: mine?.dismissedIds || [],
    archivedIds,
  });
}

export async function POST(request) {
  const viewer = await getViewer(request);
  if (!viewer) {
    return NextResponse.json(
      { success: false, message: "আগে লগইন করুন।" },
      { status: 401 }
    );
  }
  const body = await request.json().catch(() => ({}));
  const noticeId = Number(body.noticeId);
  const action = String(body.action || "");
  if (!Number.isInteger(noticeId) || noticeId <= 0) {
    return NextResponse.json(
      { success: false, message: "নোটিশ পাওয়া যায়নি।" },
      { status: 400 }
    );
  }
  const col = await stateCollection();

  // আর্কাইভ/ফিরিয়ে আনা শুধু Admin
  if (action === "archive" || action === "unarchive") {
    if (viewer.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "এটি শুধু Admin (প্রধান শিক্ষক)-এর জন্য।" },
        { status: 403 }
      );
    }
    await col.updateOne(
      { _id: ARCHIVED_DOC },
      action === "archive"
        ? { $addToSet: { archivedIds: noticeId } }
        : { $pull: { archivedIds: noticeId } },
      { upsert: true }
    );
    return NextResponse.json({ success: true });
  }

  const fields = {
    read: { $addToSet: { readIds: noticeId } },
    dismiss: { $addToSet: { dismissedIds: noticeId, readIds: noticeId } },
    restore: { $pull: { dismissedIds: noticeId } },
    "restore-all": { $set: { dismissedIds: [] } },
  };
  if (!fields[action]) {
    return NextResponse.json(
      { success: false, message: "অজানা কাজ।" },
      { status: 400 }
    );
  }
  await col.updateOne({ _id: viewer.key }, fields[action], { upsert: true });
  return NextResponse.json({ success: true });
}
