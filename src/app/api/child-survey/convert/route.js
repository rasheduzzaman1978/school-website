import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireRole } from "@/lib/session-role";
import { classLabel, CLASSES, isPrePrimaryClass } from "@/lib/classes";
import { normalizeDigits } from "@/lib/studentId";

export const dynamic = "force-dynamic";

const API_URL =
  process.env.SERVER_API_URL || "https://goyhatta-gps-server.onrender.com";
const bad = (message, status = 400) =>
  NextResponse.json({ success: false, message }, { status });

// শিশু জরিপ থেকে শিক্ষার্থী তথ্যে পাঠানো: অটো আইডিসহ নতুন শিক্ষার্থী
// তৈরি হয় (ব্যাকএন্ডে), জরিপে ভর্তি হয়েছে ও আইডি লিখে রাখা হয়।
export async function POST(request) {
  const { error, user, role } = await requireRole(request, [
    "admin",
    "teacher",
  ]);
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  if (!ObjectId.isValid(String(body.id || "")))
    return bad("শিশুর তথ্য পাওয়া যায়নি।", 404);
  const currentClass = classLabel(body.currentClass || "");
  if (!CLASSES.includes(currentClass))
    return bad("কোন শ্রেণিতে ভর্তি হবে বেছে নিন।");
  const academicYear =
    Number(normalizeDigits(body.academicYear)) || new Date().getFullYear();
  const currentSection = isPrePrimaryClass(currentClass)
    ? "প্রযোজ্য নয়"
    : ["ক", "খ", "প্রযোজ্য নয়"].includes(body.currentSection)
      ? body.currentSection
      : "ক";
  const rollRaw = normalizeDigits(body.currentRoll || "").replace(/\D/g, "");

  const { authDb } = await import("@/lib/auth");
  const col = authDb.collection("child-survey");
  const child = await col.findOne({ _id: new ObjectId(String(body.id)) });
  if (!child) return bad("শিশুর তথ্য পাওয়া যায়নি।", 404);
  if (child.studentId)
    return bad(
      `এই শিশু ইতিমধ্যে শিক্ষার্থী তথ্যে আছে (আইডি: ${child.studentId})।`,
      409
    );

  const payload = {
    name: child.name,
    gender: child.gender || undefined,
    fatherName: child.fatherName || undefined,
    fatherMobile: child.guardianMobile || undefined,
    motherName: child.motherName || undefined,
    village: child.village || undefined,
    remarks: child.remarks
      ? `শিশু জরিপ থেকে ভর্তি। ${child.remarks}`
      : "শিশু জরিপ থেকে ভর্তি।",
    dateOfBirth: child.dateOfBirth || undefined,
    currentClass,
    currentSection,
    currentRoll: rollRaw ? Number(rollRaw) : undefined,
    status: "active",
    academicYear,
    admissionYear: academicYear,
  };

  const headers = { "Content-Type": "application/json" };
  if (process.env.ADMIN_API_KEY)
    headers["x-admin-key"] = process.env.ADMIN_API_KEY;
  if (user?.name) headers["x-actor-name"] = encodeURIComponent(user.name);
  if (role) headers["x-actor-role"] = encodeURIComponent(role);

  let res;
  try {
    res = await fetch(`${API_URL}/student-info`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch {
    return bad(
      "সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।",
      502
    );
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.success)
    return bad(data?.message || "শিক্ষার্থী তথ্যে পাঠানো যায়নি।", res.status || 502);

  const studentId = data?.student?.studentId || data?.data?.studentId || "";
  await col.updateOne(
    { _id: child._id },
    {
      $set: {
        enrolled: true,
        enrolledClass: currentClass,
        studentId,
        updatedAt: new Date(),
        updatedBy: user?.name || "",
        updatedByRole: role,
      },
    }
  );
  return NextResponse.json({
    success: true,
    studentId,
    message: studentId
      ? `${child.name}-কে শিক্ষার্থী তথ্যে পাঠানো হয়েছে। আইডি: ${studentId}`
      : `${child.name}-কে শিক্ষার্থী তথ্যে পাঠানো হয়েছে।`,
  });
}
