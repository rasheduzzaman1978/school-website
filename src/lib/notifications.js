// নোটিফিকেশন: একই ডাটাবেসের "notifications" collection-এ জমা থাকে।
// backend (ফলাফল/শিক্ষার্থী তথ্য/ভর্তি/পরামর্শ) ও frontend (ছুটি/শিক্ষক তথ্য/নোটিশ)
// দুই জায়গা থেকেই এখানে লেখা হয়; ঘণ্টার আইকন /api/notifications থেকে পড়ে।
// দর্শকের অনুমতি অনুযায়ী সার্ভারেই ছাঁকা হয় — Admin সব, শিক্ষক নিজের/সংশ্লিষ্ট,
// শিক্ষার্থী নিজের ফলাফল/ছুটি ও নোটিশ। লেখায় গোপন তথ্য (মোবাইল/জন্মতারিখ) থাকে না।
import { ObjectId } from "mongodb";
import { resolveRole, GENERAL_ROLES } from "@/lib/roles";
import { getSessionUser, getStudentIdentity } from "@/lib/session-role";
import { activeNotices } from "@/lib/notices";

export async function notificationsCollection() {
  const { authDb } = await import("@/lib/auth");
  return authDb.collection("notifications");
}

// audience: { roles: ["admin","teacher","student"], userIds: [...], studentIds: [...] }
// actorKey থাকলে যিনি কাজটি করেছেন তিনি নিজের নোটিফিকেশন পাবেন না।
export async function createNotification({
  type,
  title,
  body = "",
  href = "/",
  roles = [],
  userIds = [],
  studentIds = [],
  actorKey = null,
  dedupeKey = null,
  createdAt = new Date(),
}) {
  try {
    const col = await notificationsCollection();
    const doc = {
      type,
      title: String(title).slice(0, 200),
      body: String(body).slice(0, 300),
      href,
      audience: {
        roles,
        userIds: userIds.filter(Boolean).map(String),
        studentIds: studentIds.filter(Boolean).map(String),
      },
      actorKey,
      readBy: [],
      createdAt,
    };
    if (dedupeKey) {
      await col.updateOne(
        { dedupeKey },
        { $setOnInsert: { ...doc, dedupeKey } },
        { upsert: true }
      );
    } else {
      await col.insertOne(doc);
    }
  } catch (e) {
    console.error("Notification failed:", e.message);
  }
}

// নোটিশ কোডে প্রকাশিত হয় — নতুন নোটিশ এলেই একবার নোটিফিকেশন তৈরি হবে।
export async function syncNoticeNotifications() {
  for (const n of activeNotices.slice(0, 10)) {
    const when = new Date(`${n.publishDate || n.date}T09:00:00+06:00`);
    if (Number.isNaN(when.getTime())) continue;
    // ৬০ দিনের পুরনো নোটিশে নতুন করে নোটিফিকেশন নয়
    if (Date.now() - when.getTime() > 60 * 24 * 3600 * 1000) continue;
    await createNotification({
      type: "notice",
      title: "নতুন নোটিশ প্রকাশিত হয়েছে",
      body: n.title,
      href: `/notices/${n.id}`,
      roles: ["admin", "teacher", "student", ...GENERAL_ROLES],
      dedupeKey: `notice:${n.id}:${n.publishDate || n.date}`,
      createdAt: when,
    });
  }
}

// দর্শক: লগইন অ্যাকাউন্ট (Admin/শিক্ষক/যুক্ত শিক্ষার্থী) অথবা পিন লগইনের শিক্ষার্থী
export async function getViewer(request) {
  const user = await getSessionUser(request);
  if (user) {
    const role = resolveRole(user);
    if (role === "disabled" || role === "pending") return null;
    if (role === "student") {
      return {
        key: `student:${user.linkedStudentId}`,
        role,
        userId: String(user.id),
        studentId: String(user.linkedStudentId),
      };
    }
    // পুরনো অ্যাকাউন্টে আলাদা id ঘর ছিল, এখন পরিচয় _id — আগের
    // নোটিফিকেশনে পুরনো id থাকতে পারে, তাই সব রূপই মেলানো হয়।
    let userIds = [String(user.id)];
    try {
      const { authDb } = await import("@/lib/auth");
      const or = [{ id: user.id }, { _id: user.id }];
      if (ObjectId.isValid(user.id)) or.push({ _id: new ObjectId(user.id) });
      if (user.email) or.push({ email: user.email });
      const doc = await authDb.collection("user").findOne({ $or: or });
      if (doc) userIds = [...new Set([String(user.id), doc.id, String(doc._id)].filter(Boolean).map(String))];
    } catch {}
    return { key: `user:${user.id}`, role, userId: String(user.id), userIds, studentId: null };
  }
  const student = await getStudentIdentity(request, null);
  if (student) {
    return {
      key: `student:${student.studentId}`,
      role: "student",
      userId: null,
      studentId: String(student.studentId),
    };
  }
  return null;
}

export function audienceFilter(viewer) {
  const or = [{ "audience.roles": viewer.role }];
  const userIds = viewer.userIds?.length ? viewer.userIds : viewer.userId ? [viewer.userId] : [];
  if (userIds.length) or.push({ "audience.userIds": { $in: userIds } });
  if (viewer.studentId) or.push({ "audience.studentIds": viewer.studentId });
  const actorKeys = [viewer.key, ...userIds.map((id) => `user:${id}`)];
  return { $or: or, actorKey: { $nin: [...new Set(actorKeys)] } };
}
