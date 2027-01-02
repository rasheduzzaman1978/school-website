import { NextResponse } from "next/server";
import crypto from "crypto";
import { ObjectId } from "mongodb";
import { requireRole } from "@/lib/session-role";
import { resolveRole, ALL_ROLES } from "@/lib/roles";
import { normalizeStudentId } from "@/lib/studentId";
import { normalizeMobile, isValidMobile, MOBILE_ERROR_MESSAGE } from "@/lib/mobile";
import { normalizePasswordDigits } from "@/lib/studentId";
import { normalizeUserIdentity } from "@/lib/identity-normalize";

export const dynamic = "force-dynamic";

const publicUser = (u) => ({
  id: u.id || String(u._id),
  name: u.name,
  email: u.email?.endsWith("@teacher.goyhatta.local") ? "" : u.email,
  mobile: u.mobile || u.username || "",
  role: resolveRole(u),
  linkedStudentId: u.linkedStudentId || null,
  disabled: !!u.disabled,
  mustChangePassword: !!u.mustChangePassword,
  photo: u.image || null,
  signature: u.signature || null,
  createdAt: u.createdAt || null,
});

// ব্যবহারকারীর তালিকা — শুধু Admin
export async function GET(request) {
  const { error } = await requireRole(request, ["admin"]);
  if (error) return error;
  const { authDb } = await import("@/lib/auth");
  const rawUsers = await authDb.collection("user").find({}).toArray();
  // পুরনো অ্যাকাউন্টে মোবাইল বাংলা সংখ্যায় থাকলে ইংরেজিতে বদলে দেওয়া
  const users = [];
  for (const u of rawUsers) users.push(await normalizeUserIdentity(authDb, u));
  return NextResponse.json({ success: true, users: users.map(publicUser) });
}

// সহকারী শিক্ষকের অ্যাকাউন্ট তৈরি — শুধু Admin (অস্থায়ী পাসওয়ার্ডসহ)
export async function POST(request) {
  const { error } = await requireRole(request, ["admin"]);
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  const mobile = normalizeMobile(body.mobile || "");
  // ইমেইল ঐচ্ছিক: না দিলে অভ্যন্তরীণ ঠিকানা বসে (লগইন মোবাইল দিয়েই হবে)
  const emailInput = String(body.email || "").trim().toLowerCase();
  const email = emailInput || `${mobile}@teacher.goyhatta.local`;
  const password = normalizePasswordDigits(body.password || "");
  const role = ALL_ROLES.includes(body.role) ? body.role : "teacher";
  const linkedStudentId = role === "student" ? normalizeStudentId(body.linkedStudentId) : null;
  if (!name) {
    return NextResponse.json(
      { success: false, message: "নাম দিন।" },
      { status: 400 }
    );
  }
  if (!isValidMobile(mobile)) {
    return NextResponse.json(
      { success: false, message: MOBILE_ERROR_MESSAGE },
      { status: 400 }
    );
  }
  if (emailInput && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput)) {
    return NextResponse.json(
      { success: false, message: "সঠিক ইমেইল দিন, অথবা ইমেইলের ঘর খালি রাখুন।" },
      { status: 400 }
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { success: false, message: "অস্থায়ী পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।" },
      { status: 400 }
    );
  }
  const { authDb } = await import("@/lib/auth");
  if (role === "student") {
    if (!linkedStudentId) return NextResponse.json({ success: false, message: "শিক্ষার্থী ভূমিকার জন্য সঠিক শিক্ষার্থী আইডি দিন।" }, { status: 400 });
    const apiUrl = process.env.SERVER_API_URL || "https://goyhatta-gps-server.onrender.com";
    let student = null;
    try {
      const res = await fetch(`${apiUrl}/student-info/${linkedStudentId}`, { headers: process.env.ADMIN_API_KEY ? { "x-admin-key": process.env.ADMIN_API_KEY } : {}, cache: "no-store" });
      if (res.ok) { const data = await res.json().catch(() => null); student = data?.student || data?.data || data; }
    } catch {}
    if (!student?.name) return NextResponse.json({ success: false, message: "এই আইডিতে কোনো শিক্ষার্থী পাওয়া যায়নি। আইডিটি আবার দেখুন।" }, { status: 404 });
    const dup = await authDb.collection("user").findOne({ linkedStudentId, role: "student" });
    if (dup) return NextResponse.json({ success: false, message: `এই শিক্ষার্থী আগেই ${dup.name}-এর সঙ্গে যুক্ত আছেন।` }, { status: 409 });
  }
  const existing = await authDb
    .collection("user")
    .findOne({ $or: [{ email }, { username: mobile }, { mobile }] });
  if (existing) {
    return NextResponse.json(
      { success: false, message: "এই মোবাইল নম্বর/ইমেইলে আগেই অ্যাকাউন্ট আছে।" },
      { status: 409 }
    );
  }
  const { hashPassword } = await import("better-auth/crypto");
  const now = new Date();
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  // Better Auth Mongo adapter: _id is the id and account.userId
  // (a reference to it) is stored/queried as ObjectId, while
  // accountId stays a string. A string userId never matches.
  const user = {
    _id: new ObjectId(id),
    name,
    email,
    emailVerified: false,
    image: null,
    username: mobile,
    displayUsername: mobile,
    mobile,
    mustChangePassword: true,
    role,
    linkedStudentId,
    disabled: false,
    createdAt: now,
    updatedAt: now,
  };
  await authDb.collection("user").insertOne(user);
  await authDb.collection("account").insertOne({
    _id: new ObjectId(crypto.randomUUID().replace(/-/g, "").slice(0, 24)),
    accountId: id,
    providerId: "credential",
    userId: new ObjectId(id),
    password: await hashPassword(password),
    createdAt: now,
    updatedAt: now,
  });
  return NextResponse.json({
    success: true,
    message: "ব্যবহারকারী তৈরি হয়েছে। মোবাইল নম্বর ও অস্থায়ী পাসওয়ার্ডটি তাঁকে জানিয়ে দিন; প্রথম লগইনে তিনি পাসওয়ার্ড বদলে নেবেন।",
    user: publicUser(user),
  });
}
