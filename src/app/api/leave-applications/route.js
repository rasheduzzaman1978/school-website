import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getSessionUser, getStudentIdentity } from "@/lib/session-role";
import { resolveRole } from "@/lib/roles";
import {
  CASUAL_LEAVE_TOTAL,
  LEAVE_STAFF_ROLES,
  leaveDays,
  leaveTypeForRole,
  normalizeLeaveApplication,
  todayIsoDhaka,
} from "@/lib/leave";
import { createNotification } from "@/lib/notifications";
import { getSiteBaseUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

const API_URL =
  process.env.SERVER_API_URL || "https://goyhatta-gps-server.onrender.com";

// ছুটির দরখাস্ত frontend-এর ডেটাবেসেই থাকে (ব্যবহারকারী/স্বাক্ষরের পাশে),
// যাতে শিক্ষক-শিক্ষার্থীর পরিচয় সার্ভারে যাচাই করা যায়। প্রকাশ্য নয়।
async function getCollection() {
  const { authDb } = await import("@/lib/auth");
  return { authDb, col: authDb.collection("leave-applications") };
}

async function identify(request) {
  const user = await getSessionUser(request);
  if (user) {
    const role = resolveRole(user);
    // যুক্ত শিক্ষার্থী অ্যাকাউন্ট: শুধু নিজের শিক্ষার্থী হিসেবেই
    if (role === "student")
      return { kind: "student", studentId: String(user.linkedStudentId), user };
    return { kind: role, user };
  }
  const student = await getStudentIdentity(request, null);
  if (student) return { kind: "student", studentId: student.studentId };
  return null;
}

const unauthorized = () =>
  NextResponse.json(
    { success: false, message: "আগে লগইন করুন।" },
    { status: 401 }
  );

// পুরনো Better Auth অ্যাকাউন্টে _id ObjectId থাকে, id ঘর থাকে না —
// প্রোফাইলের স্বাক্ষর পেতে ObjectId ও ইমেইল দিয়েও খুঁজতে হবে।
async function userDoc(authDb, user) {
  const or = [{ id: user.id }, { _id: user.id }];
  if (ObjectId.isValid(user.id)) or.push({ _id: new ObjectId(user.id) });
  if (user.email) or.push({ email: user.email });
  return authDb.collection("user").findOne({ $or: or });
}

async function userDocById(authDb, id) {
  const or = [{ id }, { _id: id }];
  if (ObjectId.isValid(id)) or.push({ _id: new ObjectId(id) });
  return authDb.collection("user").findOne({ $or: or });
}

async function studentProfile(studentId) {
  const headers = process.env.ADMIN_API_KEY
    ? { "x-admin-key": process.env.ADMIN_API_KEY }
    : {};
  try {
    const res = await fetch(
      `${API_URL}/student-info/${encodeURIComponent(studentId)}`,
      { headers, cache: "no-store" }
    );
    const data = await res.json().catch(() => null);
    const raw = data?.student || data?.data || data;
    if (!raw?.name) return null;
    return {
      studentId: raw.studentId || studentId,
      name: raw.name,
      currentClass: raw.currentClass || "",
      currentSection: raw.currentSection || "",
      currentRoll: raw.currentRoll ?? "",
      fatherName: raw.fatherName || "",
      motherName: raw.motherName || "",
    };
  } catch {
    return null;
  }
}

// চলতি বছরে অনুমোদিত নৈমিত্তিক ছুটির মোট দিন
async function usedDays(col, applicantId) {
  const year = todayIsoDhaka().slice(0, 4);
  const approved = await col
    .find({
      applicantId,
      status: "approved",
      type: { $in: ["teacher", "head", ...LEAVE_STAFF_ROLES] },
    })
    .toArray();
  return approved
    .filter((a) => String(a.fromDate || "").startsWith(year))
    .reduce((sum, a) => sum + (Number(a.days) || 0), 0);
}

const publicApp = (a) => normalizeLeaveApplication({ ...a, _id: String(a._id) });

export async function GET(request) {
  const who = await identify(request);
  if (
    !who ||
    !["admin", "teacher", "student", ...LEAVE_STAFF_ROLES].includes(who.kind)
  )
    return unauthorized();
  const { authDb, col } = await getCollection();

  let filter;
  if (who.kind === "admin") filter = {};
  else if (who.kind !== "student") {
    const meDoc0 = await userDoc(authDb, who.user);
    const myIds = [...new Set([who.user.id, meDoc0?.id, meDoc0 ? String(meDoc0._id) : null].filter(Boolean).map(String))];
    filter = {
      $or: [{ applicantId: { $in: myIds } }, { substituteId: { $in: myIds } }],
    };
  }
  else filter = { applicantId: `student:${who.studentId}` };

  let applications = (
    await col.find(filter).sort({ createdAt: -1 }).limit(300).toArray()
  ).map(publicApp);

  // বিকল্প শিক্ষক বাছাইয়ের তালিকা (স্বাক্ষর ছাড়া)
  const users = await authDb.collection("user").find({}).toArray();
  // Admin মোবাইল দিয়ে খুঁজতে পারবেন — আবেদনকারীর মোবাইল শুধু Admin-এর উত্তরে
  if (who.kind === "admin") {
    const mobileById = new Map();
    for (const u of users) {
      if (!u.mobile) continue;
      mobileById.set(String(u._id), u.mobile);
      if (u.id) mobileById.set(String(u.id), u.mobile);
    }
    applications = applications.map((a) => ({
      ...a,
      applicantMobile: mobileById.get(String(a.applicantId)) || "",
    }));
  }
  const teachers = users
    .filter((u) => ["admin", "teacher"].includes(resolveRole(u)))
    .map((u) => ({
      // পরিচয় এখন _id-ই; পুরনো আলাদা id ঘর ব্যবহার করলে সম্মতি/
      // নোটিফিকেশন মিলত না
      id: String(u._id),
      name: u.name,
      role: resolveRole(u),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "bn"));

  let me = null;
  if (who.kind === "student") {
    me = { student: await studentProfile(who.studentId) };
  } else {
    const doc = await userDoc(authDb, who.user);
    const used = await usedDays(col, who.user.id);
    me = {
      id: who.user.id,
      // সম্মতির তালিকা মেলাতে নিজের সব id রূপ (পুরনো id ঘর / _id)
      ids: [
        ...new Set(
          [who.user.id, doc?.id, doc ? String(doc._id) : null]
            .filter(Boolean)
            .map(String)
        ),
      ],
      name: doc?.name || who.user.name,
      signature: doc?.signature || null,
      usedDays: used,
      remainingDays: Math.max(0, CASUAL_LEAVE_TOTAL - used),
      totalDays: CASUAL_LEAVE_TOTAL,
    };
  }

  return NextResponse.json({
    success: true,
    role: who.kind,
    me,
    teachers,
    applications,
  });
}

async function notifyAdmin(subject, lines) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from:
          process.env.NOTIFY_FROM ||
          "গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয় <onboarding@resend.dev>",
        to: [process.env.NOTIFY_EMAIL || "ggps1929@gmail.com"],
        subject,
        text: `${lines.join("\n")}\n\nদেখুন: ${getSiteBaseUrl()}/leave`,
      }),
    });
  } catch {}
}

export async function POST(request) {
  const who = await identify(request);
  if (
    !who ||
    !["admin", "teacher", "student", ...LEAVE_STAFF_ROLES].includes(who.kind)
  )
    return unauthorized();
  const body = await request.json().catch(() => ({}));
  const reason = String(body.reason || "").trim().slice(0, 1000);
  const fromDate = String(body.fromDate || "");
  const toDate = String(body.toDate || "");
  const days = leaveDays(fromDate, toDate);
  if (!reason)
    return NextResponse.json(
      { success: false, message: "ছুটির কারণ লিখুন।" },
      { status: 400 }
    );
  if (!days)
    return NextResponse.json(
      { success: false, message: "সঠিক তারিখ দিন (শেষ তারিখ শুরুর আগে হতে পারবে না)।" },
      { status: 400 }
    );
  if (days > 90)
    return NextResponse.json(
      { success: false, message: "একবারে সর্বোচ্চ ৯০ দিনের দরখাস্ত করা যাবে।" },
      { status: 400 }
    );

  const { authDb, col } = await getCollection();
  const now = new Date();
  const base = {
    reason,
    fromDate,
    toDate,
    days,
    applicationDate: todayIsoDhaka(),
    createdAt: now,
    updatedAt: now,
    consentAt: null,
    decidedAt: null,
    decidedBy: null,
  };

  let doc;
  let sub = null;
  if (who.kind === "student") {
    const profile = await studentProfile(who.studentId);
    if (!profile)
      return NextResponse.json(
        { success: false, message: "শিক্ষার্থীর তথ্য পাওয়া যায়নি।" },
        { status: 404 }
      );
    doc = {
      ...base,
      type: "student",
      applicantRole: "student",
      applicantId: `student:${who.studentId}`,
      applicantName: profile.name,
      student: profile,
      guardianName: String(body.guardianName || "").trim().slice(0, 120),
      applicantSignature: null,
      substituteId: null,
      substituteName: null,
      substituteSignature: null,
      usedDaysBefore: null,
      status: "pending_approval",
    };
  } else {
    const meDoc = await userDoc(authDb, who.user);
    const substituteId = String(body.substituteId || "");
    if (!substituteId)
      return NextResponse.json(
        {
          success: false,
          message:
            who.kind === "admin"
              ? "ছুটিকালীন বিদ্যালয় পরিচালনাকারী শিক্ষক বেছে নিন।"
              : "বিকল্প শিক্ষক বেছে নিন।",
        },
        { status: 400 }
      );
    if (substituteId === who.user.id)
      return NextResponse.json(
        { success: false, message: "নিজেকে বিকল্প শিক্ষক দেওয়া যাবে না।" },
        { status: 400 }
      );
    sub = await userDocById(authDb, substituteId);
    if (sub && (String(sub._id) === String(who.user.id) || sub.id === who.user.id))
      return NextResponse.json(
        { success: false, message: "নিজেকে বিকল্প শিক্ষক দেওয়া যাবে না।" },
        { status: 400 }
      );
    if (!sub || !["admin", "teacher"].includes(resolveRole(sub)))
      return NextResponse.json(
        { success: false, message: "বিকল্প শিক্ষক পাওয়া যায়নি।" },
        { status: 400 }
      );
    doc = {
      ...base,
      type: leaveTypeForRole(who.kind),
      applicantRole: who.kind,
      applicantId: who.user.id,
      applicantName: meDoc?.name || who.user.name,
      student: null,
      guardianName: "",
      applicantSignature: meDoc?.signature || null,
      substituteId: String(sub._id),
      substituteName: sub.name,
      substituteSignature: null,
      usedDaysBefore: await usedDays(col, who.user.id),
      status: "pending_consent",
    };
  }

  const result = await col.insertOne(doc);
  const saved = publicApp({ ...doc, _id: result.insertedId });

  // নোটিফিকেশন: Admin (সিদ্ধান্তের জন্য) ও বিকল্প শিক্ষক (সম্মতির জন্য)
  await createNotification({
    type: "leave",
    title:
      doc.type === "student"
        ? "নতুন ছুটির দরখাস্ত জমা হয়েছে"
        : "ছুটির দরখাস্তে আপনার সম্মতি প্রয়োজন",
    body: `${doc.applicantName} — ${doc.days} দিনের ছুটির আবেদন`,
    href: "/leave",
    // কর্মচারীদের ক্ষেত্রে এটি শুধু সম্মতির অনুরোধ — Admin পাবেন
    // চূড়ান্ত জমার পর। শিক্ষার্থীর দরখাস্ত সরাসরি Admin-এর কাছে।
    roles: doc.type === "student" ? ["admin"] : [],
    // সম্মতির জন্য বিকল্প শিক্ষক — তাঁর সব id রূপেই পাঠানো হয়
    userIds: doc.substituteId
      ? [doc.substituteId, sub?.id, sub ? String(sub._id) : null].filter(Boolean)
      : [],
    actorKey: who.kind === "student" ? `student:${who.studentId}` : `user:${who.user.id}`,
  });

  // ইমেইলও শুধু চূড়ান্ত জমায় — কর্মচারীদের ক্ষেত্রে সম্মতির পর
  // final_submit-এ Admin নোটিফিকেশন পাবেন; শিক্ষার্থীরটা সরাসরি।
  if (doc.type === "student") {
    await notifyAdmin(`নতুন ছুটির দরখাস্ত — ${doc.applicantName}`, [
      `আবেদনকারী: ${doc.applicantName}`,
      `কারণ: ${doc.reason}`,
      `তারিখ: ${doc.fromDate} থেকে ${doc.toDate} (${doc.days} দিন)`,
    ]);
  }

  return NextResponse.json({
    success: true,
    message:
      doc.type === "student"
        ? "দরখাস্ত জমা হয়েছে।"
        : "সম্মতির অনুরোধ পাঠানো হয়েছে। সম্মতি পাওয়ার পর জমা দিতে পারবেন।",
    application: saved,
  });
}
