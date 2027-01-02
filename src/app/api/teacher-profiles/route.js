import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireRole } from "@/lib/session-role";
import { normalizeMobile, isValidMobile, MOBILE_ERROR_MESSAGE } from "@/lib/mobile";
import {
  getAllTeachers, ensureSeeded, matchOwnTeacher,
  TEACHER_FIELDS, ADMIN_ONLY_FIELDS, ROUTINE_DAYS,
} from "@/lib/teacher-profiles";
import { createNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

async function findUserDoc(db, user) {
  const or = [{ id: user.id }, { _id: user.id }];
  if (ObjectId.isValid(user.id)) or.push({ _id: new ObjectId(user.id) });
  if (user.email) or.push({ email: user.email });
  return (await db.collection("user").findOne({ $or: or })) || user;
}

// Admin: সব শিক্ষক + হালনাগাদের ইতিহাস। শিক্ষক: শুধু নিজের তথ্য।
export async function GET(request) {
  const { user, role, error } = await requireRole(request, ["admin", "teacher"]);
  if (error) return error;
  const { authDb } = await import("@/lib/auth");
  const teachers = await getAllTeachers(authDb);
  if (role === "admin") {
    const pending = await authDb
      .collection("teacher-profile-requests")
      .find({ status: "pending" }).sort({ submittedAt: 1 }).toArray();
    const audit = await authDb
      .collection("teacher-profile-audit")
      .find({}).sort({ at: -1 }).limit(100).toArray();
    return NextResponse.json({
      success: true, role, teachers,
      pending: pending.map((r) => ({
        id: String(r._id), teacherId: r.teacherId, teacherName: r.teacherName,
        updates: r.updates || {}, fields: r.fields || [],
        submittedByName: r.submittedByName, submittedAt: r.submittedAt,
      })),
      audit: audit.map((a) => ({
        id: String(a._id), teacherId: a.teacherId, teacherName: a.teacherName,
        updatedByName: a.updatedByName, updatedByRole: a.updatedByRole,
        fields: a.fields || [], action: a.action || "direct", at: a.at,
      })),
    });
  }
  const doc = await findUserDoc(authDb, user);
  const own = matchOwnTeacher(teachers, doc);
  const pending = own
    ? await authDb.collection("teacher-profile-requests")
        .findOne({ teacherId: own.id, status: "pending" })
    : null;
  return NextResponse.json({
    success: true, role, own, teachers: own ? [own] : [],
    pending: pending
      ? { id: String(pending._id), submittedAt: pending.submittedAt, fields: pending.fields || [] }
      : null,
  });
}

// হালনাগাদ: শিক্ষক শুধু নিজেরটা, Admin সবারটা। সার্ভারেই যাচাই।
export async function PUT(request) {
  const { user, role, error } = await requireRole(request, ["admin", "teacher"]);
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const teacherId = Number(body.teacherId);
  if (!teacherId) {
    return NextResponse.json({ success: false, message: "শিক্ষক বাছুন।" }, { status: 400 });
  }
  const { authDb } = await import("@/lib/auth");
  const teachers = await getAllTeachers(authDb);
  const target = teachers.find((t) => t.id === teacherId);
  if (!target) {
    return NextResponse.json({ success: false, message: "শিক্ষক পাওয়া যায়নি।" }, { status: 404 });
  }
  const doc = await findUserDoc(authDb, user);
  if (role !== "admin") {
    const own = matchOwnTeacher(teachers, doc);
    if (!own || own.id !== teacherId) {
      return NextResponse.json(
        { success: false, message: "আপনি শুধু নিজের তথ্য ও রুটিন বদলাতে পারবেন।" },
        { status: 403 }
      );
    }
  }

  const updates = {};
  const changed = [];
  const allowed = role === "admin" ? [...TEACHER_FIELDS, ...ADMIN_ONLY_FIELDS] : TEACHER_FIELDS;
  for (const field of allowed) {
    if (body[field] !== undefined) {
      const value = String(body[field] ?? "").trim().slice(0, 1000);
      if (field === "name" && !value) {
        return NextResponse.json({ success: false, message: "নাম দিন।" }, { status: 400 });
      }
      if (field === "phone" && value && !isValidMobile(value)) {
        return NextResponse.json({ success: false, message: MOBILE_ERROR_MESSAGE }, { status: 400 });
      }
      if (field === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        return NextResponse.json({ success: false, message: "সঠিক ইমেইল দিন।" }, { status: 400 });
      }
      updates[field] = field === "phone" && value ? normalizeMobile(value) : value;
      if (String(target[field] ?? "") !== updates[field]) changed.push(field);
    }
  }
  if (Array.isArray(body.routine)) {
    const routine = ROUTINE_DAYS.map((day, i) => {
      const row = body.routine.find((r) => r?.day === day) || body.routine[i] || {};
      const subjects = Array.isArray(row.subjects) ? row.subjects : [];
      return {
        day,
        subjects: Array.from({ length: 6 }, (_, j) =>
          String(subjects[j] ?? "—").trim().slice(0, 60) || "—"
        ),
      };
    });
    updates.routine = routine;
    if (JSON.stringify(target.routine) !== JSON.stringify(routine)) changed.push("routine");
  }
  if (Array.isArray(body.periodTimes)) {
    const times = Array.from({ length: 6 }, (_, i) =>
      String(body.periodTimes[i] ?? "").trim().slice(0, 30)
    );
    updates.periodTimes = times;
    if (JSON.stringify(target.periodTimes) !== JSON.stringify(times)) changed.push("periodTimes");
  }

  const now = new Date();
  const updatedByName = doc.name || user.name || "";
  if (role !== "admin") {
    // শিক্ষকের হালনাগাদ Admin অনুমোদন না করা পর্যন্ত অপেক্ষমাণ থাকবে;
    // পাবলিক শিক্ষক পেজে আগের তথ্যই দেখাবে।
    await authDb.collection("teacher-profile-requests").updateOne(
      { teacherId, status: "pending" },
      { $set: {
          teacherId, teacherName: target.name, updates,
          fields: changed.length ? changed : ["(কোনো পরিবর্তন নেই)"],
          submittedByName: updatedByName, submittedByRole: role, submittedById: String(user.id),
          status: "pending", submittedAt: now,
        } },
      { upsert: true }
    );
    await authDb.collection("teacher-profile-audit").insertOne({
      teacherId, teacherName: target.name, updatedByName, updatedByRole: role,
      action: "submit", fields: changed.length ? changed : ["(কোনো পরিবর্তন নেই)"], at: now,
    });
    await createNotification({
      type: "teacher-profile",
      title: "শিক্ষকের তথ্য/রুটিন হালনাগাদের অনুরোধ",
      body: `${updatedByName} নিজের তথ্য হালনাগাদ জমা দিয়েছেন — অনুমোদন অপেক্ষমাণ`,
      href: "/teacher-profile",
      roles: ["admin"],
      actorKey: `user:${user.id}`,
    });
    return NextResponse.json({
      success: true, pending: true,
      message: "আপনার হালনাগাদ জমা হয়েছে। প্রধান শিক্ষক অনুমোদন করলে শিক্ষক পেজে দেখা যাবে।",
    });
  }
  const col = await ensureSeeded(authDb);
  await col.updateOne(
    { teacherId },
    { $set: { ...updates, lastUpdatedBy: updatedByName, lastUpdatedByRole: role, lastUpdatedAt: now } }
  );
  await authDb.collection("teacher-profile-audit").insertOne({
    teacherId, teacherName: updates.name || target.name,
    updatedByName, updatedByRole: role,
    action: "direct",
    fields: changed.length ? changed : ["(কোনো পরিবর্তন নেই)"],
    at: now,
  });
  await createNotification({
    type: "teacher-profile",
    title: "শিক্ষকের তথ্য/রুটিন হালনাগাদ হয়েছে",
    body: `${updates.name || target.name}-এর তথ্য হালনাগাদ করা হয়েছে`,
    href: "/teachers",
    roles: ["teacher"],
    actorKey: `user:${user.id}`,
  });
  return NextResponse.json({ success: true, message: "তথ্য হালনাগাদ হয়েছে।" });
}
