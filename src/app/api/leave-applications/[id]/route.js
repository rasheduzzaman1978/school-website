import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getSessionUser } from "@/lib/session-role";
import { resolveRole } from "@/lib/roles";
import { verifyStudentToken, STUDENT_COOKIE } from "@/lib/student-pin-token";
import { createNotification } from "@/lib/notifications";
import {
  deriveLeaveStatus,
  normalizeLeaveApplication,
} from "@/lib/leave";

export const dynamic = "force-dynamic";

// দরখাস্তের কাজ: সম্মতি (বিকল্প শিক্ষক), অনুমোদন/বাতিল (Admin), মুছে ফেলা।
async function identify(request) {
  const user = await getSessionUser(request);
  if (user) {
    const kind = resolveRole(user);
    return kind === "student"
      ? { kind, user, studentId: String(user.linkedStudentId) }
      : { kind, user };
  }
  const student = verifyStudentToken(request.cookies.get(STUDENT_COOKIE)?.value);
  if (student) return { kind: "student", studentId: student.sub };
  return null;
}

async function load(id) {
  if (!ObjectId.isValid(id)) return {};
  const { authDb } = await import("@/lib/auth");
  const col = authDb.collection("leave-applications");
  const doc = await col.findOne({ _id: new ObjectId(id) });
  return { authDb, col, doc };
}

const fail = (message, status) =>
  NextResponse.json({ success: false, message }, { status });

export async function PATCH(request, { params }) {
  const who = await identify(request);
  if (!who) return fail("আগে লগইন করুন।", 401);
  const { id } = await params;
  const { authDb, col, doc } = await load(id);
  if (!doc) return fail("দরখাস্ত পাওয়া যায়নি।", 404);
  const body = await request.json().catch(() => ({}));
  const action = body.action;
  // সংরক্ষিত status পুরনো/অমিল হলেও consentAt/submittedAt থেকে আসল
  // অবস্থা বের করা হয় — আটকে যাওয়া রেকর্ডও জমা দেওয়া যাবে।
  const docStatus = deriveLeaveStatus(doc);
  const now = new Date();
  let updates = null;

  if (action === "consent") {
    // শুধু যাঁর নাম দেওয়া হয়েছে সেই শিক্ষকই সম্মতি দিতে পারবেন
    if (who.kind !== "teacher" && who.kind !== "admin")
      return fail("এই কাজের অনুমতি আপনার নেই।", 403);
    const meOr = [{ id: who.user.id }, { _id: who.user.id }];
    if (ObjectId.isValid(who.user.id)) meOr.push({ _id: new ObjectId(who.user.id) });
    if (who.user.email) meOr.push({ email: who.user.email });
    const meDoc = await authDb.collection("user").findOne({ $or: meOr });
    const myIds = [who.user.id, meDoc?.id, meDoc ? String(meDoc._id) : null].filter(Boolean).map(String);
    if (!myIds.includes(String(doc.substituteId)))
      return fail("এই দরখাস্তে আপনার নাম দেওয়া হয়নি।", 403);
    if (docStatus !== "pending_consent")
      return fail("এই দরখাস্তে সম্মতি দেওয়ার অবস্থা নেই।", 400);
    const or = [{ id: who.user.id }, { _id: who.user.id }];
    if (ObjectId.isValid(who.user.id))
      or.push({ _id: new ObjectId(who.user.id) });
    if (who.user.email) or.push({ email: who.user.email });
    const me = await authDb.collection("user").findOne({ $or: or });
    updates = {
      substituteSignature: me?.signature || null,
      consentAt: now,
      // সম্মতি আলাদা ধাপ: এখনো চূড়ান্ত জমা হয়নি। আবেদনকারী
      // "জমা দিন" চাপলে তবেই Admin-এর কাছে যাবে।
      status: "consent_given",
    };
  } else if (action === "final_submit") {
    // চূড়ান্ত জমা: শুধু আবেদনকারী, সম্মতি পাওয়ার পরই
    if (!who.user || doc.applicantId !== who.user.id) {
      // পুরনো id রূপেও মেলানো
      const or = who.user
        ? [{ id: who.user.id }, { _id: who.user.id }]
        : [];
      if (who.user && ObjectId.isValid(who.user.id))
        or.push({ _id: new ObjectId(who.user.id) });
      if (who.user?.email) or.push({ email: who.user.email });
      const meDoc = or.length
        ? await authDb.collection("user").findOne({ $or: or })
        : null;
      const myIds = [who.user?.id, meDoc?.id, meDoc ? String(meDoc._id) : null]
        .filter(Boolean)
        .map(String);
      if (!myIds.includes(String(doc.applicantId)))
        return fail("এই দরখাস্ত জমা দেওয়ার অনুমতি আপনার নেই।", 403);
    }
    if (docStatus === "pending_consent" || !doc.consentAt)
      return fail(
        "বিকল্প/পরিচালনাকারী শিক্ষকের সম্মতি ছাড়া জমা দেওয়া যাবে না। সম্মতি পাওয়ার পর জমা দিন।",
        400
      );
    if (docStatus !== "consent_given")
      return fail("এই দরখাস্ত আগেই জমা দেওয়া হয়েছে।", 400);
    updates = {
      // প্রধান শিক্ষকেরটা অফিসে জমা; বাকিদেরটা Admin-এর অনুমোদনের অপেক্ষায়
      status: doc.type === "head" ? "submitted" : "pending_approval",
      submittedAt: now,
    };
  } else if (action === "approve" || action === "reject") {
    if (who.kind !== "admin")
      return fail("এটি শুধু Admin (প্রধান শিক্ষক)-এর জন্য।", 403);
    // সম্মতি বাধ্যতামূলক: বিকল্প/পরিচালনাকারী শিক্ষকের সম্মতির আগে
    // অনুমোদন করা যাবে না (বাতিল করা যাবে)। শিক্ষার্থীর সম্মতি লাগে না।
    if (
      action === "approve" &&
      ["pending_consent", "consent_given"].includes(docStatus)
    )
      return fail(
        docStatus === "pending_consent"
          ? "বিকল্প/পরিচালনাকারী শিক্ষকের সম্মতির অপেক্ষায় আছে। সম্মতি ও চূড়ান্ত জমার পর অনুমোদন করা যাবে।"
          : "সম্মতি পাওয়া গেছে, কিন্তু আবেদনকারী এখনো চূড়ান্ত জমা দেননি। জমার পর অনুমোদন করা যাবে।",
        400
      );
    const allowed =
      doc.type === "head"
        ? ["submitted", "pending_consent", "approved", "rejected"]
        : ["pending_approval", "pending_consent"];
    if (!allowed.includes(docStatus))
      return fail("এই দরখাস্তের সিদ্ধান্ত আগেই হয়েছে।", 400);
    // বাতিলে কারণ বাধ্যতামূলক — আবেদনকারী তালিকা ও নোটিফিকেশনে দেখবেন
    const rejectionReason = String(body.rejectionReason || "")
      .trim()
      .slice(0, 500);
    if (action === "reject" && !rejectionReason)
      return fail("বাতিলের কারণ বেছে নিন অথবা লিখুন।", 400);
    updates = {
      status: action === "approve" ? "approved" : "rejected",
      rejectionReason: action === "reject" ? rejectionReason : null,
      decidedAt: now,
      decidedBy: who.user.name || "Admin",
    };
  } else {
    return fail("অজানা কাজ।", 400);
  }

  updates.updatedAt = now;
  await col.updateOne({ _id: doc._id }, { $set: updates });

  // নোটিফিকেশন: সম্মতি হলে Admin+আবেদনকারী, সিদ্ধান্ত হলে আবেদনকারী
  const applicantStudentId = String(doc.applicantId || "").startsWith("student:")
    ? String(doc.applicantId).slice(8)
    : null;
  // আবেদনকারী ও বিকল্প শিক্ষকের সব id রূপ (পুরনো id ঘর / _id) —
  // যাতে সিদ্ধান্তের নোটিফিকেশন আবেদনকারীর ঘণ্টায় অবশ্যই পৌঁছায়
  const idForms = async (id) => {
    if (!id) return [];
    const or = [{ id }, { _id: id }];
    if (ObjectId.isValid(id)) or.push({ _id: new ObjectId(id) });
    const u = await authDb.collection("user").findOne({ $or: or });
    return [...new Set([id, u?.id, u ? String(u._id) : null].filter(Boolean).map(String))];
  };
  const applicantIds = applicantStudentId ? [] : await idForms(doc.applicantId);
  const substituteIds =
    action === "consent" || action === "final_submit"
      ? []
      : await idForms(doc.substituteId);
  await createNotification({
    type: "leave",
    title:
      action === "consent"
        ? "ছুটির দরখাস্তে সম্মতি দেওয়া হয়েছে — এখন জমা দিন"
        : action === "final_submit"
          ? "নতুন ছুটির দরখাস্ত জমা হয়েছে"
          : action === "approve"
            ? "ছুটির দরখাস্ত অনুমোদিত হয়েছে"
            : "ছুটির দরখাস্ত বাতিল করা হয়েছে",
    body:
      action === "reject"
        ? `${doc.applicantName} — বাতিলের কারণ: ${updates.rejectionReason}`
        : `${doc.applicantName} — ${doc.days} দিনের ছুটির আবেদন`,
    href: "/leave",
    // সম্মতির খবর শুধু আবেদনকারীকে; চূড়ান্ত জমার খবর Admin-কে
    roles:
      action === "final_submit" && doc.type !== "head" ? ["admin"] : [],
    userIds:
      action === "final_submit"
        ? []
        : [...applicantIds, ...substituteIds],
    studentIds: applicantStudentId ? [applicantStudentId] : [],
    actorKey: `user:${who.user.id}`,
  });
  return NextResponse.json({
    success: true,
    message:
      action === "consent"
        ? "সম্মতি দেওয়া হয়েছে, স্বাক্ষর যুক্ত হয়েছে। আবেদনকারী এখন জমা দিতে পারবেন।"
        : action === "final_submit"
          ? doc.type === "head"
            ? "দরখাস্ত জমা দেওয়া হয়েছে।"
            : "দরখাস্ত জমা হয়েছে, প্রধান শিক্ষকের কাছে পাঠানো হয়েছে। অনুমোদনের পর প্রিন্ট/PDF করা যাবে।"
          : action === "approve"
            ? "দরখাস্ত অনুমোদিত হয়েছে।"
            : `দরখাস্ত বাতিল করা হয়েছে। বাতিলের কারণ: ${updates.rejectionReason}`,
    application: normalizeLeaveApplication({
      ...doc,
      ...updates,
      _id: String(doc._id),
    }),
  });
}

export async function DELETE(request, { params }) {
  const who = await identify(request);
  if (!who) return fail("আগে লগইন করুন।", 401);
  const { id } = await params;
  const { authDb, col, doc } = await load(id);
  if (!doc) return fail("দরখাস্ত পাওয়া যায়নি।", 404);
  const isOwner =
    (who.user && doc.applicantId === who.user.id) ||
    (who.kind === "student" && doc.applicantId === `student:${who.studentId}`);
  if (who.kind !== "admin" && !isOwner)
    return fail("এই দরখাস্ত মুছে ফেলার অনুমতি আপনার নেই।", 403);
  await col.deleteOne({ _id: doc._id });
  if (!isOwner) {
    const applicantStudentId = String(doc.applicantId || "").startsWith("student:")
      ? String(doc.applicantId).slice(8)
      : null;
    let userIds = [];
    if (!applicantStudentId && doc.applicantId) {
      const or = [{ id: doc.applicantId }, { _id: doc.applicantId }];
      if (ObjectId.isValid(doc.applicantId)) or.push({ _id: new ObjectId(doc.applicantId) });
      const u = await authDb.collection("user").findOne({ $or: or });
      userIds = [...new Set([doc.applicantId, u?.id, u ? String(u._id) : null].filter(Boolean).map(String))];
    }
    await createNotification({
      type: "leave",
      title: "ছুটির দরখাস্ত মুছে ফেলা হয়েছে",
      body: `${doc.applicantName} — ${doc.days} দিনের ছুটির আবেদন`,
      href: "/leave",
      userIds,
      studentIds: applicantStudentId ? [applicantStudentId] : [],
      actorKey: who.user ? `user:${who.user.id}` : `student:${who.studentId}`,
    });
  }
  return NextResponse.json({ success: true, message: "দরখাস্ত মুছে ফেলা হয়েছে।" });
}
