import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireRole } from "@/lib/session-role";
import { normalizeMobile, isValidMobile, MOBILE_ERROR_MESSAGE } from "@/lib/mobile";
import { normalizeGender, classLabel, CLASSES } from "@/lib/classes";
import { normalizeDigits } from "@/lib/studentId";

export const dynamic = "force-dynamic";

// শিশু জরিপ frontend-এর ডেটাবেসে থাকে (হাজিরা/ছুটির মতো), যাতে
// Admin/শিক্ষকের পরিচয় সার্ভারে যাচাই করা যায়। অভিভাবকের মোবাইল
// শুধু লগইন করা Admin/শিক্ষকই পাবেন — পাবলিক API-তে কখনো যাবে না।
async function getCollection() {
  const { authDb } = await import("@/lib/auth");
  return authDb.collection("child-survey");
}

const clean = (doc) => (doc ? { ...doc, _id: String(doc._id) } : null);
const bad = (message, status = 400) =>
  NextResponse.json({ success: false, message }, { status });

function sanitize(input = {}) {
  const name = String(input.name || "").trim();
  if (!name) return { error: "শিশুর নাম দিন।" };
  const gender = normalizeGender(input.gender);
  if (!gender) return { error: "ছেলে না মেয়ে বেছে নিন।" };
  const dateOfBirth = String(input.dateOfBirth || "").trim();
  if (dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth))
    return { error: "জন্ম তারিখ সঠিকভাবে লিখুন (যেমন: ১২-০৬-২০২১)।" };
  if (dateOfBirth && Number.isNaN(Date.parse(dateOfBirth)))
    return { error: "জন্ম তারিখ সঠিকভাবে লিখুন (যেমন: ১২-০৬-২০২১)।" };
  let ageYears = null;
  if (!dateOfBirth && input.ageYears !== "" && input.ageYears != null) {
    ageYears = Number(normalizeDigits(input.ageYears));
    if (!Number.isFinite(ageYears) || ageYears < 0 || ageYears > 20)
      return { error: "বয়স সঠিকভাবে দিন।" };
  }
  if (!dateOfBirth && ageYears == null)
    return { error: "জন্ম তারিখ অথবা বয়স দিন।" };
  const guardianMobileRaw = String(input.guardianMobile || "").trim();
  if (guardianMobileRaw && !isValidMobile(guardianMobileRaw))
    return { error: MOBILE_ERROR_MESSAGE };
  const surveyYear =
    Number(normalizeDigits(input.surveyYear)) || new Date().getFullYear();
  if (surveyYear < 2000 || surveyYear > 2100)
    return { error: "জরিপের বছর সঠিকভাবে দিন।" };
  const enrolled =
    input.enrolled === true ||
    ["true", "হ্যাঁ", "ভর্তি হয়েছে", "ভর্তি হয়েছে"].includes(
      String(input.enrolled).trim()
    );
  let enrolledClass = "";
  if (enrolled && input.enrolledClass) {
    enrolledClass = classLabel(input.enrolledClass);
    if (!CLASSES.includes(enrolledClass))
      return { error: "ভর্তির শ্রেণি সঠিকভাবে বেছে নিন।" };
  }
  return {
    doc: {
      name,
      gender,
      dateOfBirth: dateOfBirth || "",
      ageYears,
      fatherName: String(input.fatherName || "").trim(),
      motherName: String(input.motherName || "").trim(),
      guardianMobile: guardianMobileRaw
        ? normalizeMobile(guardianMobileRaw)
        : "",
      village: String(input.village || "").trim(),
      remarks: String(input.remarks || "").trim(),
      surveyYear,
      enrolled,
      enrolledClass,
    },
  };
}

export async function GET(request) {
  const { error } = await requireRole(request, ["admin", "teacher"]);
  if (error) return error;
  const col = await getCollection();
  const url = new URL(request.url);
  const year = Number(url.searchParams.get("surveyYear"));
  const filter = year ? { surveyYear: year } : {};
  const items = await col
    .find(filter)
    .sort({ village: 1, name: 1 })
    .limit(5000)
    .toArray();
  return NextResponse.json({ success: true, items: items.map(clean) });
}

export async function POST(request) {
  const { error, user, role } = await requireRole(request, [
    "admin",
    "teacher",
  ]);
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const col = await getCollection();
  const now = new Date();
  const meta = {
    createdAt: now,
    updatedAt: now,
    createdBy: user?.name || "",
    createdByRole: role,
  };
  // Excel আমদানি: { items: [...] }
  if (Array.isArray(body.items)) {
    if (!body.items.length) return bad("আমদানির জন্য কোনো সারি নেই।");
    if (body.items.length > 2000)
      return bad("একবারে সর্বোচ্চ ২০০০ সারি আমদানি করা যাবে।");
    const docs = [];
    const errors = [];
    body.items.forEach((item, i) => {
      const { doc, error: e } = sanitize(item);
      if (e) errors.push(`সারি ${i + 2}: ${e}`);
      else docs.push({ ...doc, ...meta });
    });
    if (errors.length && !docs.length)
      return bad(errors.slice(0, 5).join(" "));
    if (docs.length) await col.insertMany(docs);
    return NextResponse.json({
      success: true,
      inserted: docs.length,
      errors: errors.slice(0, 10),
      message: `${docs.length} জন শিশুর তথ্য যোগ করা হয়েছে।`,
    });
  }
  const { doc, error: e } = sanitize(body);
  if (e) return bad(e);
  const res = await col.insertOne({ ...doc, ...meta });
  const saved = await col.findOne({ _id: res.insertedId });
  return NextResponse.json(
    { success: true, item: clean(saved) },
    { status: 201 }
  );
}

export async function PATCH(request) {
  const { error, user, role } = await requireRole(request, [
    "admin",
    "teacher",
  ]);
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  if (!ObjectId.isValid(String(body.id || "")))
    return bad("শিশুর তথ্য পাওয়া যায়নি।", 404);
  const { doc, error: e } = sanitize(body);
  if (e) return bad(e);
  const col = await getCollection();
  const res = await col.findOneAndUpdate(
    { _id: new ObjectId(String(body.id)) },
    {
      $set: {
        ...doc,
        updatedAt: new Date(),
        updatedBy: user?.name || "",
        updatedByRole: role,
      },
    },
    { returnDocument: "after" }
  );
  const saved = res?.value || res;
  if (!saved?._id) return bad("শিশুর তথ্য পাওয়া যায়নি।", 404);
  return NextResponse.json({ success: true, item: clean(saved) });
}

export async function DELETE(request) {
  const { error } = await requireRole(request, ["admin", "teacher"]);
  if (error) return error;
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!ObjectId.isValid(id)) return bad("শিশুর তথ্য পাওয়া যায়নি।", 404);
  const col = await getCollection();
  const res = await col.deleteOne({ _id: new ObjectId(id) });
  if (!res.deletedCount) return bad("শিশুর তথ্য পাওয়া যায়নি।", 404);
  return NextResponse.json({ success: true, message: "তথ্য মুছে ফেলা হয়েছে।" });
}
