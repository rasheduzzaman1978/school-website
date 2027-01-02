import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session-role";
import { resolveRole, GENERAL_ROLES } from "@/lib/roles";
import { normalizeMobile, isValidMobile, MOBILE_ERROR_MESSAGE } from "@/lib/mobile";
import { validateProfileImage } from "@/lib/user-profile";
import { ObjectId } from "mongodb";

// পুরনো Better Auth অ্যাকাউন্টে _id ObjectId থাকে, id ঘর থাকে না;
// হাতে তৈরি শিক্ষক অ্যাকাউন্টে id ঘর থাকে — দুটোই খুঁজতে হবে।
async function findUserDoc(authDb, user) {
  const or = [{ id: user.id }, { _id: user.id }];
  if (ObjectId.isValid(user.id)) or.push({ _id: new ObjectId(user.id) });
  const byId = await authDb.collection("user").findOne({ $or: or });
  if (byId) return byId;
  if (user.email) return authDb.collection("user").findOne({ email: user.email });
  return null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PLACEHOLDER_SUFFIX = "@teacher.goyhatta.local";
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const dynamic = "force-dynamic";

// নিজের প্রোফাইল — শিক্ষক/Admin। স্বাক্ষর শুধু নিজের লগইনেই আসে।
export async function GET(request) {
  const { user, error } = await requireRole(request, ["admin", "teacher", ...GENERAL_ROLES]);
  if (error) return error;
  const { authDb } = await import("@/lib/auth");
  const doc = await findUserDoc(authDb, user);
  if (!doc) {
    return NextResponse.json(
      { success: false, message: "অ্যাকাউন্ট পাওয়া যায়নি।" },
      { status: 404 }
    );
  }
  return NextResponse.json({
    success: true,
    profile: {
      id: doc.id || String(doc._id),
      name: doc.name || "",
      email: doc.email?.endsWith("@teacher.goyhatta.local") ? "" : doc.email || "",
      mobile: doc.mobile || doc.username || "",
      role: resolveRole(doc),
      photo: doc.image || null,
      signature: doc.signature || null,
    },
  });
}

// নিজের প্রোফাইল হালনাগাদ: নাম, মোবাইল, ইমেইল, ছবি, স্বাক্ষর
export async function PATCH(request) {
  const { user, error } = await requireRole(request, ["admin", "teacher", ...GENERAL_ROLES]);
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const { authDb } = await import("@/lib/auth");
  const doc = await findUserDoc(authDb, user);
  if (!doc) {
    return NextResponse.json(
      { success: false, message: "অ্যাকাউন্ট পাওয়া যায়নি।" },
      { status: 404 }
    );
  }
  const updates = { updatedAt: new Date() };
  if (body.name !== undefined) {
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json(
        { success: false, message: "নাম দিন।" },
        { status: 400 }
      );
    }
    updates.name = name;
  }
  if (body.mobile !== undefined && String(body.mobile).trim()) {
    const mobile = normalizeMobile(body.mobile);
    if (!isValidMobile(mobile)) {
      return NextResponse.json(
        { success: false, message: MOBILE_ERROR_MESSAGE },
        { status: 400 }
      );
    }
    const dup = await authDb.collection("user").findOne({
      $or: [{ username: mobile }, { mobile }],
      _id: { $ne: doc._id },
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
  let emailChanged = false;
  if (body.email !== undefined) {
    const email = String(body.email || "").trim().toLowerCase();
    const currentEmail = doc.email?.endsWith(PLACEHOLDER_SUFFIX)
      ? ""
      : String(doc.email || "").trim().toLowerCase();
    if (!email) {
      if (currentEmail) {
        return NextResponse.json(
          { success: false, message: "ইমেইল মুছে ফেলা যাবে না। বদলাতে চাইলে নতুন ইমেইল লিখুন।" },
          { status: 400 }
        );
      }
    } else if (!EMAIL_RE.test(email) || email.endsWith(PLACEHOLDER_SUFFIX)) {
      return NextResponse.json(
        { success: false, message: "সঠিক ইমেইল ঠিকানা দিন (যেমন: name@gmail.com)।" },
        { status: 400 }
      );
    } else if (email !== currentEmail) {
      const dup = await authDb.collection("user").findOne({
        email: { $regex: `^${escapeRegExp(email)}$`, $options: "i" },
        _id: { $ne: doc._id },
      });
      if (dup) {
        return NextResponse.json(
          {
            success: false,
            message:
              "এই ইমেইল দিয়ে আগেই আরেকটি অ্যাকাউন্ট আছে। সেই অ্যাকাউন্টটি বন্ধ বা মুছে ফেলার পর আবার চেষ্টা করুন।",
          },
          { status: 409 }
        );
      }
      updates.email = email;
      updates.emailVerified = false;
      emailChanged = true;
    }
  }
  if (body.photo !== undefined) {
    const { value, error: imgError } = validateProfileImage(body.photo, "photo");
    if (imgError) {
      return NextResponse.json({ success: false, message: imgError }, { status: 400 });
    }
    updates.image = value;
  }
  if (body.signature !== undefined) {
    const { value, error: imgError } = validateProfileImage(body.signature, "signature");
    if (imgError) {
      return NextResponse.json({ success: false, message: imgError }, { status: 400 });
    }
    updates.signature = value;
  }
  await authDb.collection("user").updateOne({ _id: doc._id }, { $set: updates });
  return NextResponse.json({
    success: true,
    message: emailChanged
      ? "প্রোফাইল হালনাগাদ হয়েছে। এখন এই ইমেইল দিয়েও লগইন করা যাবে।"
      : "প্রোফাইল হালনাগাদ হয়েছে।",
  });
}
