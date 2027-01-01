import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session-role";
import { normalizeMobile, isValidMobile, MOBILE_ERROR_MESSAGE } from "@/lib/mobile";
import { resolveRole } from "@/lib/roles";
import { validateProfileImage } from "@/lib/user-profile";

export const dynamic = "force-dynamic";

// ব্যবহারকারী বন্ধ/চালু, ভূমিকা বদল, পাসওয়ার্ড রিসেট — শুধু Admin
export async function PATCH(request, { params }) {
  const { user: admin, error } = await requireRole(request, ["admin"]);
  if (error) return error;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  // নিজের মোবাইল নম্বর বসানো যাবে (মোবাইল দিয়েও লগইনের জন্য);
  // নিজেকে বন্ধ/ভূমিকা বদল করা যাবে না
  if (id === admin.id && (body.disabled !== undefined || body.role !== undefined)) {
    return NextResponse.json(
      { success: false, message: "নিজের অ্যাকাউন্ট নিজে বন্ধ বা ভূমিকা বদল করা যাবে না।" },
      { status: 400 }
    );
  }
  const { authDb } = await import("@/lib/auth");
  const target = await authDb
    .collection("user")
    .findOne({ $or: [{ id }, { _id: id }] });
  if (!target) {
    return NextResponse.json(
      { success: false, message: "ব্যবহারকারী পাওয়া যায়নি।" },
      { status: 404 }
    );
  }
  const updates = { updatedAt: new Date() };
  if (body.name !== undefined) {
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json({ success: false, message: "নাম দিন।" }, { status: 400 });
    }
    updates.name = name;
  }
  if (body.photo !== undefined) {
    const { value, error: imgError } = validateProfileImage(body.photo, "photo");
    if (imgError) return NextResponse.json({ success: false, message: imgError }, { status: 400 });
    updates.image = value;
  }
  if (body.signature !== undefined) {
    const { value, error: imgError } = validateProfileImage(body.signature, "signature");
    if (imgError) return NextResponse.json({ success: false, message: imgError }, { status: 400 });
    updates.signature = value;
  }
  if (typeof body.disabled === "boolean") updates.disabled = body.disabled;
  if (["admin", "teacher", "pending"].includes(body.role)) {
    updates.role = body.role;
  }
  if (body.mobile !== undefined) {
    const mobile = normalizeMobile(body.mobile);
    if (!isValidMobile(mobile)) {
      return NextResponse.json(
        { success: false, message: MOBILE_ERROR_MESSAGE },
        { status: 400 }
      );
    }
    const dup = await authDb.collection("user").findOne({
      $or: [{ username: mobile }, { mobile }],
      _id: { $ne: target._id },
    });
    if (dup) {
      return NextResponse.json(
        { success: false, message: "এই মোবাইল নম্বরে আগেই অ্যাকাউন্ট আছে।" },
        { status: 409 }
      );
    }
    updates.mobile = mobile;
    updates.username = mobile;
    updates.displayUsername = mobile;
  }
  await authDb
    .collection("user")
    .updateOne({ _id: target._id }, { $set: updates });

  if (body.password) {
    if (String(body.password).length < 8) {
      return NextResponse.json(
        { success: false, message: "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।" },
        { status: 400 }
      );
    }
    const { hashPassword } = await import("better-auth/crypto");
    await authDb.collection("account").updateOne(
      { userId: target.id || id, providerId: "credential" },
      { $set: { password: await hashPassword(String(body.password)), updatedAt: new Date() } }
    );
    await authDb
      .collection("user")
      .updateOne({ _id: target._id }, { $set: { mustChangePassword: true } });
    // পুরনো সেশন বাতিল
    await authDb.collection("session").deleteMany({ userId: target.id || id });
  }
  if (updates.disabled) {
    await authDb.collection("session").deleteMany({ userId: target.id || id });
  }
  return NextResponse.json({ success: true, message: "হালনাগাদ হয়েছে।" });
}

// ব্যবহারকারী স্থায়ীভাবে মোছা — শুধু Admin। নিজেকে বা শেষ Admin-কে মোছা যাবে না।
export async function DELETE(request, { params }) {
  const { user: admin, error } = await requireRole(request, ["admin"]);
  if (error) return error;
  const { id } = await params;
  if (id === admin.id) {
    return NextResponse.json(
      { success: false, message: "নিজের অ্যাকাউন্ট নিজে মোছা যাবে না।" },
      { status: 400 }
    );
  }
  const { authDb } = await import("@/lib/auth");
  const target = await authDb
    .collection("user")
    .findOne({ $or: [{ id }, { _id: id }] });
  if (!target) {
    return NextResponse.json(
      { success: false, message: "ব্যবহারকারী পাওয়া যায়নি।" },
      { status: 404 }
    );
  }
  if (resolveRole(target) === "admin") {
    const all = await authDb.collection("user").find({}).toArray();
    const adminCount = all.filter((u) => resolveRole(u) === "admin").length;
    if (adminCount <= 1) {
      return NextResponse.json(
        { success: false, message: "শেষ Admin-কে মোছা যাবে না। আগে আরেকজনকে Admin করুন।" },
        { status: 400 }
      );
    }
  }
  const userId = target.id || id;
  await authDb.collection("session").deleteMany({ userId });
  await authDb.collection("account").deleteMany({ userId });
  await authDb.collection("user").deleteOne({ _id: target._id });
  return NextResponse.json({
    success: true,
    message: `${target.name}-এর অ্যাকাউন্ট স্থায়ীভাবে মুছে ফেলা হয়েছে।`,
  });
}
