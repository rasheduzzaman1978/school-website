import { NextResponse } from "next/server";
import { getSessionUser, getStudentIdentity } from "@/lib/session-role";
import { resolveRole } from "@/lib/roles";
import { CLASSES, classLabel, isPrePrimaryClass } from "@/lib/classes";
import { monthWorkingDays, monthBreakdown, todayIsoDhaka } from "@/lib/holidays";

export const dynamic = "force-dynamic";

// হাজিরা frontend-এর ডেটাবেসে থাকে (ছুটির দরখাস্তের মতো), যাতে
// শিক্ষক/Admin/শিক্ষার্থীর পরিচয় সার্ভারে যাচাই করা যায়।
// অভিভাবকের মোবাইল এখানে সংরক্ষিত হয় না — শুধু শিক্ষার্থীর আইডি ও অবস্থা।
async function getCollection() {
  const { authDb } = await import("@/lib/auth");
  return authDb.collection("attendance");
}

const unauthorized = () =>
  NextResponse.json(
    { success: false, message: "আগে লগইন করুন।" },
    { status: 401 }
  );
const forbidden = () =>
  NextResponse.json(
    { success: false, message: "এই কাজের অনুমতি আপনার নেই।" },
    { status: 403 }
  );

async function identify(request) {
  const user = await getSessionUser(request);
  if (user) {
    const role = resolveRole(user);
    if (role === "student")
      return { kind: "student", studentId: String(user.linkedStudentId), user };
    return { kind: role, user };
  }
  const student = await getStudentIdentity(request, null);
  if (student) return { kind: "student", studentId: student.studentId };
  return null;
}

const isIsoDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ""));
const clean = (doc) => (doc ? { ...doc, _id: String(doc._id) } : null);
// প্রাক-প্রাথমিকে শাখা নেই: হাজিরা "প্রযোজ্য নয়" শাখায় থাকবে;
// পুরনো "ক"/ফাঁকা শাখায় নেওয়া হাজিরাও খুঁজে পাওয়া যাবে।
const sectionQuery = (className, section) =>
  isPrePrimaryClass(className) && section === "প্রযোজ্য নয়"
    ? { $in: ["প্রযোজ্য নয়", "ক", ""] }
    : section;

export async function GET(request) {
  const who = await identify(request);
  if (!who) return unauthorized();
  const url = new URL(request.url);
  const date = url.searchParams.get("date") || "";
  const month = url.searchParams.get("month") || "";
  const className = classLabel(url.searchParams.get("class") || "");
  const from = url.searchParams.get("from") || "";
  const to = url.searchParams.get("to") || "";
  const workingDaysMonth = url.searchParams.get("workingDaysMonth") || "";
  const section = (url.searchParams.get("section") || "").trim();
  const col = await getCollection();

  // শিক্ষার্থী: শুধু নিজের হাজিরার সারসংক্ষেপ (চলতি মাস বা নির্দিষ্ট মাস)
  if (who.kind === "student") {
    const m = /^\d{4}-\d{2}$/.test(month)
      ? month
      : new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }).slice(0, 7);
    const docs = await col
      .find({ date: { $regex: `^${m}-` }, "records.studentId": String(who.studentId) })
      .sort({ date: 1 })
      .toArray();
    let present = 0;
    let absent = 0;
    const days = docs.map((d) => {
      const rec = (d.records || []).find(
        (r) => String(r.studentId) === String(who.studentId)
      );
      if (rec?.status === "present") present += 1;
      else if (rec?.status === "absent") absent += 1;
      return { date: d.date, status: rec?.status || "" };
    });
    const [yy, mm] = m.split("-").map(Number);
    const { totalWorkingDays } = monthWorkingDays(yy, mm, todayIsoDhaka());
    const fullWorkingDays = monthBreakdown(yy, mm).workingDays.length;
    const { authDb } = await import("@/lib/auth");
    const overrideDoc = await authDb
      .collection("app-settings")
      .findOne({ _id: `attendance-working-days-${m}` });
    const overrideValue = Number(overrideDoc?.workingDays);
    const effectiveFullWorkingDays =
      Number.isInteger(overrideValue) && overrideValue >= 0 && overrideValue <= 31
        ? overrideValue
        : fullWorkingDays;
    const perfectAttendance =
      absent === 0 &&
      effectiveFullWorkingDays > 0 &&
      present >= effectiveFullWorkingDays;
    return NextResponse.json({
      success: true,
      month: m,
      present,
      absent,
      workingDays: totalWorkingDays,
      fullWorkingDays: effectiveFullWorkingDays,
      perfectAttendance,
      percent: totalWorkingDays
        ? Math.round((present / totalWorkingDays) * 100)
        : null,
      days,
    });
  }

  if (!["admin", "teacher"].includes(who.kind)) return forbidden();

  // মাসের কর্মদিবসের ম্যানুয়াল সংখ্যা (থাকলে)
  if (/^\d{4}-\d{2}$/.test(workingDaysMonth)) {
    const { authDb } = await import("@/lib/auth");
    const doc = await authDb
      .collection("app-settings")
      .findOne({ _id: `attendance-working-days-${workingDaysMonth}` });
    const value = Number(doc?.workingDays);
    return NextResponse.json({
      success: true,
      month: workingDaysMonth,
      workingDaysOverride:
        Number.isInteger(value) && value >= 0 && value <= 31 ? value : null,
    });
  }

  // তারিখের পরিসর: নির্দিষ্ট সময়ের হাজিরা (শিক্ষার্থীর অনুপস্থিতি দেখার জন্য)
  if (isIsoDate(from) && isIsoDate(to) && from <= to) {
    const query = { date: { $gte: from, $lte: to } };
    if (className) query.className = className;
    if (section) query.section = sectionQuery(className, section);
    const docs = await col.find(query).sort({ date: 1 }).toArray();
    return NextResponse.json({ success: true, records: docs.map(clean) });
  }

  // মাসিক শীট: নির্দিষ্ট মাস + শ্রেণি + শাখার সব দিনের রেকর্ড
  if (/^\d{4}-\d{2}$/.test(month)) {
    const query = { date: { $regex: `^${month}-` } };
    if (className) query.className = className;
    if (section) query.section = sectionQuery(className, section);
    const docs = await col.find(query).sort({ date: 1 }).toArray();
    return NextResponse.json({ success: true, records: docs.map(clean) });
  }

  if (!isIsoDate(date)) {
    return NextResponse.json(
      { success: false, message: "সঠিক তারিখ দিন।" },
      { status: 400 }
    );
  }

  // নির্দিষ্ট শ্রেণি-শাখার এক দিনের হাজিরা (সম্পাদনার জন্য)
  if (className && section) {
    const doc = await col.findOne({ date, className, section: sectionQuery(className, section) });
    return NextResponse.json({ success: true, record: clean(doc) });
  }

  // দিনের সারসংক্ষেপ: সব শ্রেণি-শাখা
  const docs = await col.find({ date }).toArray();
  return NextResponse.json({ success: true, records: docs.map(clean) });
}

export async function POST(request) {
  const who = await identify(request);
  if (!who) return unauthorized();
  if (!["admin", "teacher"].includes(who.kind)) return forbidden();

  const body = await request.json().catch(() => null);
  const date = String(body?.date || "");
  const className = classLabel(body?.className || "");
  const section = isPrePrimaryClass(className)
    ? "প্রযোজ্য নয়"
    : String(body?.section || "").trim();
  const academicYear = Number(body?.academicYear) || null;
  const records = Array.isArray(body?.records) ? body.records : [];

  if (!isIsoDate(date)) {
    return NextResponse.json(
      { success: false, message: "সঠিক তারিখ দিন।" },
      { status: 400 }
    );
  }
  if (!CLASSES.includes(className) || !section) {
    return NextResponse.json(
      { success: false, message: "শ্রেণি ও শাখা বেছে নিন।" },
      { status: 400 }
    );
  }
  if (!records.length || records.length > 300) {
    return NextResponse.json(
      { success: false, message: "শিক্ষার্থীর তালিকা পাওয়া যায়নি।" },
      { status: 400 }
    );
  }
  const cleanRecords = [];
  for (const r of records) {
    const studentId = String(r?.studentId || "").trim();
    const status = r?.status === "absent" ? "absent" : "present";
    if (!studentId) continue;
    cleanRecords.push({
      studentId,
      name: String(r?.name || "").slice(0, 120),
      roll: r?.roll ?? "",
      status,
    });
  }
  if (!cleanRecords.length) {
    return NextResponse.json(
      { success: false, message: "শিক্ষার্থীর তালিকা পাওয়া যায়নি।" },
      { status: 400 }
    );
  }

  const col = await getCollection();
  const now = new Date();
  const existing = await col.findOne({ date, className, section: sectionQuery(className, section) });
  const doc = {
    date,
    className,
    section,
    academicYear,
    records: cleanRecords,
    presentCount: cleanRecords.filter((r) => r.status === "present").length,
    absentCount: cleanRecords.filter((r) => r.status === "absent").length,
    takenById: who.user.id,
    takenByName: who.user.name || "",
    takenByRole: who.kind,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
  if (existing) {
    await col.updateOne({ _id: existing._id }, { $set: doc });
  } else {
    await col.updateOne(
      { date, className, section },
      { $set: doc },
      { upsert: true }
    );
  }
  const saved = await col.findOne({ date, className, section });
  return NextResponse.json({
    success: true,
    message: existing ? "হাজিরা হালনাগাদ হয়েছে।" : "হাজিরা সংরক্ষিত হয়েছে।",
    record: clean(saved),
  });
}

// মাসের কর্মদিবসের সংখ্যা ম্যানুয়ালি বসানো/মুছে ফেলা (Admin/শিক্ষক)।
// workingDays খালি/null দিলে অটো হিসাবই চলবে।
export async function PUT(request) {
  const who = await identify(request);
  if (!who) return unauthorized();
  if (!["admin", "teacher"].includes(who.kind)) return forbidden();
  const body = await request.json().catch(() => null);
  const month = String(body?.month || "");
  if (!/^\d{4}-\d{2}$/.test(month)) {
    return NextResponse.json(
      { success: false, message: "সঠিক মাস দিন।" },
      { status: 400 }
    );
  }
  const raw = body?.workingDays;
  const { authDb } = await import("@/lib/auth");
  const settings = authDb.collection("app-settings");
  const id = `attendance-working-days-${month}`;
  if (raw === null || raw === undefined || raw === "") {
    await settings.deleteOne({ _id: id });
    return NextResponse.json({
      success: true,
      month,
      workingDaysOverride: null,
      message: "কর্মদিবসের অটো হিসাব চালু হয়েছে।",
    });
  }
  const value = Number(
    String(raw).replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d))
  );
  if (!Number.isInteger(value) || value < 0 || value > 31) {
    return NextResponse.json(
      { success: false, message: "কর্মদিবস ০ থেকে ৩১-এর মধ্যে হতে হবে।" },
      { status: 400 }
    );
  }
  await settings.updateOne(
    { _id: id },
    {
      $set: {
        workingDays: value,
        updatedAt: new Date(),
        updatedBy: who.user?.name || "",
      },
    },
    { upsert: true }
  );
  return NextResponse.json({
    success: true,
    month,
    workingDaysOverride: value,
    message: "কর্মদিবসের সংখ্যা সংরক্ষিত হয়েছে।",
  });
}


// এক দিনের শ্রেণি-শাখার হাজিরা মুছে ফেলা: Admin যেকোনো, শিক্ষক শুধু নিজের নেওয়া।
export async function DELETE(request) {
  const who = await identify(request);
  if (!who) return unauthorized();
  if (!["admin", "teacher"].includes(who.kind)) return forbidden();
  const url = new URL(request.url);
  const body = await request.json().catch(() => null);
  const date = String(body?.date || url.searchParams.get("date") || "");
  const className = classLabel(body?.className || url.searchParams.get("class") || "");
  const rawSection = String(body?.section || url.searchParams.get("section") || "").trim();
  const section = isPrePrimaryClass(className) ? "প্রযোজ্য নয়" : rawSection;
  if (!isIsoDate(date) || !CLASSES.includes(className) || !section) {
    return NextResponse.json(
      { success: false, message: "তারিখ, শ্রেণি ও শাখা ঠিকমতো দিন।" },
      { status: 400 }
    );
  }
  const col = await getCollection();
  const existing = await col.findOne({ date, className, section: sectionQuery(className, section) });
  if (!existing) {
    return NextResponse.json(
      { success: false, message: "এই দিনের হাজিরা পাওয়া যায়নি।" },
      { status: 404 }
    );
  }
  if (who.kind === "teacher" && String(existing.takenById || "") !== String(who.user.id)) {
    return NextResponse.json(
      { success: false, message: "শুধু নিজের নেওয়া হাজিরা মুছতে পারবেন। Admin-কে বলুন।" },
      { status: 403 }
    );
  }
  await col.deleteOne({ _id: existing._id });
  return NextResponse.json({
    success: true,
    message: "হাজিরা মুছে ফেলা হয়েছে।",
  });
}
