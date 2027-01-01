import { NextResponse } from "next/server";
import { getStudentIdentity } from "@/lib/session-role";
import { getResultPublishEntries } from "@/lib/result-publish";
import {
  RESULT_EXAMS,
  isResultPublished,
  resultPublishMessage,
} from "@/lib/result-exams";

export const dynamic = "force-dynamic";
const API_URL =
  process.env.SERVER_API_URL || "https://goyhatta-gps-server.onrender.com";

// শিক্ষার্থীর নিজের তথ্য ও ফলাফল — কুকির আইডির বাইরে কিছুই নয়,
// অভিভাবকের মোবাইল/গ্রাম/জন্মতারিখ এখানে আসে না।
export async function GET(request) {
  // পিন লগইন অথবা Admin-এর যুক্ত করা Google/ইমেইল শিক্ষার্থী অ্যাকাউন্ট
  const student = await getStudentIdentity(request);
  if (!student) {
    return NextResponse.json(
      { success: false, message: "আগে শিক্ষার্থী হিসেবে লগইন করুন।" },
      { status: 401 }
    );
  }
  const headers = process.env.ADMIN_API_KEY
    ? { "x-admin-key": process.env.ADMIN_API_KEY }
    : {};
  try {
    const [infoRes, resultsRes] = await Promise.all([
      fetch(`${API_URL}/student-info/${encodeURIComponent(student.studentId)}`, {
        headers,
        cache: "no-store",
      }),
      fetch(`${API_URL}/results`, { cache: "no-store" }),
    ]);
    const infoData = await infoRes.json().catch(() => null);
    const raw = infoData?.student || infoData?.data || infoData;
    const profile = raw
      ? {
          studentId: raw.studentId,
          name: raw.name,
          gender: raw.gender,
          fatherName: raw.fatherName,
          motherName: raw.motherName,
          currentClass: raw.currentClass,
          currentSection: raw.currentSection,
          currentRoll: raw.currentRoll,
          academicYear: raw.academicYear,
          photo: raw.photo || null,
        }
      : null;
    const resultsData = await resultsRes.json().catch(() => null);
    const all = Array.isArray(resultsData)
      ? resultsData
      : resultsData?.results || resultsData?.data || [];
    const results = all.filter(
      (r) => String(r.studentId) === String(student.studentId)
    );
    // অপ্রকাশিত ফলাফল backend-ই বাদ দেয়; এখানে শুধু প্রকাশের বার্তা
    const publishEntries = await getResultPublishEntries();
    const noticeYears = [
      ...new Set(
        [profile?.academicYear, new Date().getFullYear()]
          .map(Number)
          .filter((y) => Number.isInteger(y))
      ),
    ];
    const publishNotices = noticeYears.flatMap((year) =>
      RESULT_EXAMS.filter(
        (e) => !isResultPublished(year, e.value, publishEntries)
      ).map((e) => ({
        year,
        examName: e.value,
        label: e.label,
        message: resultPublishMessage(year, e.value, publishEntries),
      }))
    );
    return NextResponse.json({
      success: true,
      studentId: student.studentId,
      mustChange: !!student.mustChange,
      viaAccount: !!student.viaAccount,
      profile,
      results,
      publishNotices,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।" },
      { status: 502 }
    );
  }
}
