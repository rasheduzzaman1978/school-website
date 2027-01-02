import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session-role";
import { normalizeMobile, isValidMobile, MOBILE_ERROR_MESSAGE } from "@/lib/mobile";
import { resolveRole, ALL_ROLES } from "@/lib/roles";
import { validateProfileImage } from "@/lib/user-profile";
import { normalizeStudentId, normalizePasswordDigits } from "@/lib/studentId";
import { ObjectId } from "mongodb";
import { repairAuthRecordShape, userIdQueryValues, storedUserId } from "@/lib/identity-normalize";
import crypto from "crypto";

export const dynamic = "force-dynamic";

// পুরনো Better Auth অ্যাকাউন্টে _id ObjectId থাকে, id ঘর থাকে না;
// হাতে তৈরি শিক্ষক অ্যাকাউন্টে id ঘর থাকে। তালিকা থেকে আসা আইডি
// (u.id || String(u._id)) দুই ক্ষেত্রেই মেলাতে হবে, নইলে
// "ব্যবহারকারী পাওয়া যায়নি" আসে। ইমেইল দিয়েও খোঁজা যায়।
async function findTarget(authDb, id) {
  const or = [{ id }, { _id: id }];
  if (ObjectId.isValid(id)) or.push({ _id: new ObjectId(id) });
  if (String(id).includes("@")) or.push({ email: String(id).toLowerCase() });
  return authDb.collection("user").findOne({ $or: or });
}

// session/account-এ userId কোন রূপে আছে তা অ্যাকাউন্টভেদে বদলায় —
// সব সম্ভাব্য রূপেই পরিষ্কার করতে হবে।
function userIdVariants(target, id) {
  // account/session userId may be string (hand-made) or ObjectId
  // (Better Auth) — match both forms.
  return userIdQueryValues([target.id, String(target._id), id]);
}

function isSelf(target, admin) {
  return (
    (target.id && target.id === admin.id) ||
    String(target._id) === String(admin.id) ||
    (target.email && admin.email && target.email === admin.email)
  );
}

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
  const foundTarget = await findTarget(authDb, id);
  if (!foundTarget) {
    return NextResponse.json(
      { success: false, message: "ব্যবহারকারী পাওয়া যায়নি।" },
      { status: 404 }
    );
  }
  const target = await repairAuthRecordShape(authDb, foundTarget);
  if (isSelf(foundTarget, admin) && (body.disabled !== undefined || body.role !== undefined)) {
    return NextResponse.json(
      { success: false, message: "নিজের অ্যাকাউন্ট নিজে বন্ধ বা ভূমিকা বদল করা যাবে না।" },
      { status: 400 }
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
  // পরের লগইনে পাসওয়ার্ড বদল বাধ্যতামূলক করা / শর্ত তুলে নেওয়া (Admin)
  if (typeof body.mustChangePassword === "boolean") {
    if (body.mustChangePassword) {
      const credential = await authDb.collection("account").findOne({
        userId: { $in: userIdVariants(target, id) },
        providerId: "credential",
        password: { $exists: true, $ne: null },
      });
      if (!credential) {
        return NextResponse.json(
          { success: false, message: "এই অ্যাকাউন্টে পাসওয়ার্ড নেই (Google লগইন), তাই পাসওয়ার্ড বদলের শর্ত দেওয়া যাবে না। আগে পাসওয়ার্ড রিসেট করে অস্থায়ী পাসওয়ার্ড বসান।" },
          { status: 400 }
        );
      }
    }
    updates.mustChangePassword = body.mustChangePassword;
  }
  if (ALL_ROLES.includes(body.role)) {
    updates.role = body.role;
  }
  // শিক্ষার্থী ভূমিকা: নির্দিষ্ট শিক্ষার্থীর আইডির সঙ্গে যুক্ত করতে হবে।
  // অন্য ভূমিকায় গেলে যুক্ত আইডি মুছে যাবে (unlink)।
  const nextRole = updates.role || resolveRole(target);
  if (body.disabled === true && resolveRole(target) === "admin") {
    const all = await authDb.collection("user").find({}).toArray();
    if (all.filter((u) => resolveRole(u) === "admin").length <= 1) {
      return NextResponse.json(
        { success: false, message: "শেষ Admin-কে বন্ধ করা যাবে না। আগে আরেকজনকে Admin করুন।" },
        { status: 400 }
      );
    }
  }
  if (resolveRole(target) === "admin" && nextRole !== "admin") {
    const all = await authDb.collection("user").find({}).toArray();
    if (all.filter((u) => resolveRole(u) === "admin").length <= 1) {
      return NextResponse.json(
        { success: false, message: "শেষ Admin-এর ভূমিকা বদলানো যাবে না। আগে আরেকজনকে Admin করুন।" },
        { status: 400 }
      );
    }
  }
  if (nextRole === "student") {
    const rawId =
      body.linkedStudentId !== undefined
        ? body.linkedStudentId
        : target.linkedStudentId;
    const linkedStudentId = normalizeStudentId(rawId);
    if (!linkedStudentId) {
      return NextResponse.json(
        { success: false, message: "শিক্ষার্থী ভূমিকার জন্য সঠিক শিক্ষার্থী আইডি দিন।" },
        { status: 400 }
      );
    }
    // শিক্ষার্থী সত্যিই আছে কিনা ব্যাকএন্ডে যাচাই
    const apiUrl =
      process.env.SERVER_API_URL || "https://goyhatta-gps-server.onrender.com";
    let student = null;
    try {
      const res = await fetch(`${apiUrl}/student-info/${linkedStudentId}`, {
        headers: process.env.ADMIN_API_KEY
          ? { "x-admin-key": process.env.ADMIN_API_KEY }
          : {},
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        student = data?.student || data?.data || data;
      }
    } catch {}
    if (!student?.name) {
      return NextResponse.json(
        { success: false, message: "এই আইডিতে কোনো শিক্ষার্থী পাওয়া যায়নি। আইডিটি আবার দেখুন।" },
        { status: 404 }
      );
    }
    // একই শিক্ষার্থী অন্য অ্যাকাউন্টে যুক্ত থাকলে সতর্ক করে আটকানো
    const dup = await authDb.collection("user").findOne({
      linkedStudentId,
      role: "student",
      _id: { $ne: target._id },
    });
    if (dup) {
      return NextResponse.json(
        {
          success: false,
          message: `এই শিক্ষার্থী আগেই ${dup.name} (${dup.email || "অন্য অ্যাকাউন্ট"})-এর সঙ্গে যুক্ত আছেন। আগে সেখান থেকে যুক্ত অবস্থা তুলে নিন।`,
        },
        { status: 409 }
      );
    }
    updates.linkedStudentId = linkedStudentId;
  } else if (updates.role) {
    updates.linkedStudentId = null;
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
    const hashed = await hashPassword(normalizePasswordDigits(body.password));
    const reset = await authDb.collection("account").updateOne(
      { userId: { $in: userIdVariants(target, id) }, providerId: "credential" },
      { $set: { password: hashed, updatedAt: new Date() } }
    );
    if (!reset.matchedCount) {
      // No credential account yet (e.g. Google-only): create one so
      // the reset password actually works for mobile/email login.
      const now = new Date();
      await authDb.collection("account").insertOne({
        _id: new ObjectId(crypto.randomUUID().replace(/-/g, "").slice(0, 24)),
        accountId: String(target._id),
        providerId: "credential",
        userId: storedUserId(String(target._id)),
        password: hashed,
        createdAt: now,
        updatedAt: now,
      });
    }
    await authDb
      .collection("user")
      .updateOne({ _id: target._id }, { $set: { mustChangePassword: true } });
    // পুরনো সেশন বাতিল
    await authDb.collection("session").deleteMany({ userId: { $in: userIdVariants(target, id) } });
  }
  if (updates.disabled) {
    await authDb.collection("session").deleteMany({ userId: { $in: userIdVariants(target, id) } });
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
  const target = await findTarget(authDb, id);
  if (!target) {
    return NextResponse.json(
      { success: false, message: "ব্যবহারকারী পাওয়া যায়নি।" },
      { status: 404 }
    );
  }
  if (isSelf(target, admin)) {
    return NextResponse.json(
      { success: false, message: "নিজের অ্যাকাউন্ট নিজে মোছা যাবে না।" },
      { status: 400 }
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
  const userIds = userIdVariants(target, id);
  await authDb.collection("session").deleteMany({ userId: { $in: userIds } });
  await authDb.collection("account").deleteMany({ $or: [{ userId: { $in: userIds } }, { providerId: "credential", accountId: { $in: [target.id, String(target._id), id].filter(Boolean) } }] });
  await authDb.collection("user").deleteOne({ _id: target._id });
  return NextResponse.json({
    success: true,
    message: `${target.name}-এর অ্যাকাউন্ট স্থায়ীভাবে মুছে ফেলা হয়েছে।`,
  });
}
