import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session-role";
import { resolveRole } from "@/lib/roles";
import { todayIsoDhaka } from "@/lib/leave";
import { getAllTeachers, matchOwnTeacher } from "@/lib/teacher-profiles";
import { normalizePersonName } from "@/lib/user-profile";

export const dynamic = "force-dynamic";

// বছরের সবচেয়ে কম নৈমিত্তিক ছুটি নেওয়া শিক্ষক(দের) অভিনন্দন কার্ড।
// প্রকাশ্য কার্ড শুধু জানুয়ারিতে (আগের বছরের হিসাব), সবাই দেখতে পারবেন।
// Admin যেকোনো সময় ?preview=1&year=YYYY দিয়ে প্রিভিউ দেখতে পারবেন।
// হিসাব: ওই বছরে অনুমোদিত (approved) শিক্ষক/প্রধান শিক্ষকের দরখাস্তের
// মোট দিন; শিক্ষক তালিকার সবাই তুলনায় থাকেন (ছুটি না নিলে ০ দিন)।
// ওই বছরে কোনো অনুমোদিত দরখাস্ত না থাকলে কার্ড দেখানো হবে না।
export async function GET(request) {
  const url = new URL(request.url);
  const preview = url.searchParams.get("preview") === "1";
  const today = todayIsoDhaka(); // YYYY-MM-DD (Asia/Dhaka)
  const currentYear = Number(today.slice(0, 4));
  const isJanuary = today.slice(5, 7) === "01";

  let year;
  if (preview) {
    const user = await getSessionUser(request);
    if (!user)
      return NextResponse.json(
        { success: false, message: "আগে লগইন করুন।" },
        { status: 401 }
      );
    if (resolveRole(user) !== "admin")
      return NextResponse.json(
        { success: false, message: "এটি শুধু Admin (প্রধান শিক্ষক)-এর জন্য।" },
        { status: 403 }
      );
    const asked = Number(url.searchParams.get("year"));
    year =
      Number.isInteger(asked) && asked >= 2020 && asked <= currentYear
        ? asked
        : currentYear;
  } else {
    if (!isJanuary)
      return NextResponse.json({ success: true, show: false, honorees: [] });
    year = currentYear - 1;
  }

  try {
    const { authDb } = await import("@/lib/auth");
    const [teachers, users, applications] = await Promise.all([
      getAllTeachers(authDb),
      authDb.collection("user").find({}).toArray(),
      authDb
        .collection("leave-applications")
        .find({ status: "approved", type: { $in: ["teacher", "head"] } })
        .toArray(),
    ]);

    const yearApps = applications.filter((a) =>
      String(a.fromDate || "").startsWith(String(year))
    );
    if (!yearApps.length)
      return NextResponse.json({
        success: true,
        show: false,
        preview,
        year,
        honorees: [],
      });

    // আসল শিক্ষক তালিকাই তুলনার ভিত্তি (শূন্যপদ বাদ) — পুরনো/ডুপ্লিকেট
    // অ্যাকাউন্ট যেন হিসাবে না আসে।
    const realTeachers = teachers.filter(
      (t) => t.id !== 1 && t.name && t.name !== "শূন্যপদ"
    );
    const daysByTeacherId = new Map(realTeachers.map((t) => [t.id, 0]));
    const userById = new Map();
    for (const u of users) {
      if (u.id) userById.set(String(u.id), u);
      if (u._id) userById.set(String(u._id), u);
    }

    for (const app of yearApps) {
      const account = userById.get(String(app.applicantId || ""));
      const matched =
        (account && matchOwnTeacher(realTeachers, account)) ||
        realTeachers.find(
          (t) =>
            normalizePersonName(t.name) ===
            normalizePersonName(app.applicantName)
        ) ||
        null;
      if (!matched) continue;
      daysByTeacherId.set(
        matched.id,
        (daysByTeacherId.get(matched.id) || 0) + (Number(app.days) || 0)
      );
    }

    const minDays = Math.min(...daysByTeacherId.values());
    const uploadedPhoto = (teacher) => {
      const u = users.find(
        (x) =>
          ["admin", "teacher"].includes(resolveRole(x)) &&
          normalizePersonName(x.name) === normalizePersonName(teacher.name) &&
          typeof x.image === "string" &&
          x.image.startsWith("data:image/")
      );
      return u?.image || teacher.image || "";
    };

    const honorees = realTeachers
      .filter((t) => daysByTeacherId.get(t.id) === minDays)
      .map((t) => ({
        name: t.name,
        designation: t.designation || "সহকারী শিক্ষক",
        photo: uploadedPhoto(t),
        days: minDays,
      }));

    return NextResponse.json({
      success: true,
      show: honorees.length > 0,
      preview,
      year,
      honorees,
    });
  } catch (error) {
    console.error("leave-honorees failed:", error);
    return NextResponse.json({ success: true, show: false, honorees: [] });
  }
}
