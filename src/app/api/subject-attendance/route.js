import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session-role";
import { resolveRole } from "@/lib/roles";
import { CLASSES, classLabel, isPrePrimaryClass } from "@/lib/classes";

export const dynamic = "force-dynamic";

// বিষয়ভিত্তিক (পিরিয়ডভিত্তিক) হাজিরা: দৈনিক হাজিরা থেকে আলাদা
// collection-এ থাকে, দৈনিক হাজিরার হিসাবে কোনো প্রভাব পড়ে না।
// অভিভাবকের মোবাইল এখানে সংরক্ষিত হয় না।
async function getCollection() {
  const { authDb } = await import("@/lib/auth");
  return authDb.collection("subject-attendance");
}

const unauthorized = () =>
  NextResponse.json({ success: false, message: "আগে লগইন করুন।" }, { status: 401 });
const forbidden = (message = "এই কাজের অনুমতি আপনার নেই।") =>
  NextResponse.json({ success: false, message }, { status: 403 });
const bad = (message) => NextResponse.json({ success: false, message }, { status: 400 });

async function identify(request) {
  const user = await getSessionUser(request);
  if (!user) return null;
  const role = resolveRole(user);
  if (!["admin", "teacher"].includes(role)) return { kind: role, user };
  return { kind: role, user };
}

const isIsoDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ""));
const clean = (doc) => (doc ? { ...doc, _id: String(doc._id) } : null);
const sectionQuery = (className, section) =>
  isPrePrimaryClass(className) && section === "প্রযোজ্য নয়"
    ? { $in: ["প্রযোজ্য নয়", "ক", ""] }
    : section;
const parsePeriod = (v) => {
  const n = Number(String(v ?? "").replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)));
  return Number.isInteger(n) && n >= 1 && n <= 8 ? n : null;
};

export async function GET(request) {
  const who = await identify(request);
  if (!who) return unauthorized();
  if (!["admin", "teacher"].includes(who.kind)) return forbidden();
  const url = new URL(request.url);
  const date = url.searchParams.get("date") || "";
  if (!isIsoDate(date)) return bad("সঠিক তারিখ দিন।");
  const className = classLabel(url.searchParams.get("class") || "");
  const section = (url.searchParams.get("section") || "").trim();
  const period = parsePeriod(url.searchParams.get("period"));
  const col = await getCollection();

  // নির্দিষ্ট শ্রেণি-শাখা-পিরিয়ডের হাজিরা (সম্পাদনার জন্য)
  if (className && section && period) {
    const doc = await col.findOne({
      date,
      className,
      section: sectionQuery(className, section),
      period,
    });
    return NextResponse.json({ success: true, record: clean(doc) });
  }
  // দিনের সব পিরিয়ডের সারসংক্ষেপ
  const docs = await col.find({ date }).sort({ period: 1, className: 1 }).toArray();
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
  const period = parsePeriod(body?.period);
  const subject = String(body?.subject || "").trim().slice(0, 80);
  const academicYear = Number(body?.academicYear) || null;
  const records = Array.isArray(body?.records) ? body.records : [];

  if (!isIsoDate(date)) return bad("সঠিক তারিখ দিন।");
  if (!CLASSES.includes(className) || !section) return bad("শ্রেণি ও শাখা বেছে নিন।");
  if (!period) return bad("পিরিয়ড বেছে নিন (১ম–৮ম)।");
  if (!subject) return bad("বিষয় বেছে নিন বা লিখুন।");
  if (!records.length || records.length > 300)
    return bad("শিক্ষার্থীর তালিকা পাওয়া যায়নি।");

  const cleanRecords = [];
  for (const r of records) {
    const studentId = String(r?.studentId || "").trim();
    if (!studentId) continue;
    cleanRecords.push({
      studentId,
      name: String(r?.name || "").slice(0, 120),
      roll: r?.roll ?? "",
      status: r?.status === "absent" ? "absent" : "present",
    });
  }
  if (!cleanRecords.length) return bad("শিক্ষার্থীর তালিকা পাওয়া যায়নি।");

  const col = await getCollection();
  const existing = await col.findOne({
    date,
    className,
    section: sectionQuery(className, section),
    period,
  });
  if (
    existing &&
    who.kind === "teacher" &&
    String(existing.takenById || "") !== String(who.user.id)
  ) {
    return forbidden(
      `এই পিরিয়ডের হাজিরা ${existing.takenByName || "অন্য শিক্ষক"} নিয়েছেন — শুধু তিনি বা Admin বদলাতে পারবেন।`
    );
  }
  const now = new Date();
  const doc = {
    date,
    className,
    section,
    period,
    subject,
    academicYear,
    records: cleanRecords,
    presentCount: cleanRecords.filter((r) => r.status === "present").length,
    absentCount: cleanRecords.filter((r) => r.status === "absent").length,
    takenById: existing?.takenById || who.user.id,
    takenByName: existing?.takenByName || who.user.name || "",
    takenByRole: existing?.takenByRole || who.kind,
    updatedByName: who.user.name || "",
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
  if (existing) await col.updateOne({ _id: existing._id }, { $set: doc });
  else
    await col.updateOne({ date, className, section, period }, { $set: doc }, { upsert: true });
  const saved = await col.findOne({ date, className, section, period });
  return NextResponse.json({
    success: true,
    message: existing ? "বিষয়ভিত্তিক হাজিরা হালনাগাদ হয়েছে।" : "বিষয়ভিত্তিক হাজিরা সংরক্ষিত হয়েছে।",
    record: clean(saved),
  });
}

// মুছে ফেলা: Admin যেকোনো, শিক্ষক শুধু নিজের নেওয়া।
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
  const period = parsePeriod(body?.period ?? url.searchParams.get("period"));
  if (!isIsoDate(date) || !CLASSES.includes(className) || !section || !period)
    return bad("তারিখ, শ্রেণি, শাখা ও পিরিয়ড ঠিকমতো দিন।");
  const col = await getCollection();
  const existing = await col.findOne({
    date,
    className,
    section: sectionQuery(className, section),
    period,
  });
  if (!existing)
    return NextResponse.json(
      { success: false, message: "এই পিরিয়ডের হাজিরা পাওয়া যায়নি।" },
      { status: 404 }
    );
  if (who.kind === "teacher" && String(existing.takenById || "") !== String(who.user.id))
    return forbidden("শুধু নিজের নেওয়া হাজিরা মুছতে পারবেন। Admin-কে বলুন।");
  await col.deleteOne({ _id: existing._id });
  return NextResponse.json({ success: true, message: "বিষয়ভিত্তিক হাজিরা মুছে ফেলা হয়েছে।" });
}
