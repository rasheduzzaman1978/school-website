import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session-role";
import {
  getResultPublishEntries,
  setResultPublishEntry,
} from "@/lib/result-publish";
import { RESULT_EXAMS } from "@/lib/result-exams";

export const dynamic = "force-dynamic";

// প্রকাশের সেটিংস Admin/শিক্ষক দেখতে পারবেন (লগইন ছাড়া 401)
export async function GET(request) {
  const { error } = await requireRole(request, ["admin", "teacher"]);
  if (error) return error;
  const entries = await getResultPublishEntries();
  return NextResponse.json({ success: true, entries });
}

// শুধু Admin (প্রধান শিক্ষক) প্রকাশ/অপ্রকাশিত/নির্ধারণ করতে পারবেন
export async function PUT(request) {
  const { error, user } = await requireRole(request, ["admin"]);
  if (error) return error;
  let body = {};
  try {
    body = await request.json();
  } catch {}
  const year = Number(
    String(body.year ?? "").replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d))
  );
  const exam = RESULT_EXAMS.find((e) => e.value === body.examName);
  if (!Number.isInteger(year) || year < 2000 || year > 2100 || !exam) {
    return NextResponse.json(
      { success: false, message: "সঠিক শিক্ষাবর্ষ ও পরীক্ষা বেছে নিন।" },
      { status: 400 }
    );
  }
  let publishAt = null;
  if (body.publishAt) {
    const parsed = new Date(body.publishAt);
    if (Number.isNaN(parsed.getTime())) {
      return NextResponse.json(
        { success: false, message: "প্রকাশের তারিখ-সময় সঠিক নয়।" },
        { status: 400 }
      );
    }
    publishAt = parsed.toISOString();
  }
  const entry = await setResultPublishEntry(
    {
      year,
      examName: exam.value,
      published: body.published === true,
      publishAt,
      message: String(body.message || "").trim().slice(0, 300),
    },
    user?.name || ""
  );
  const entries = await getResultPublishEntries();
  return NextResponse.json({
    success: true,
    entry,
    entries,
    message: entry.published
      ? "ফলাফল প্রকাশিত করা হয়েছে।"
      : publishAt
        ? "প্রকাশের তারিখ-সময় নির্ধারণ করা হয়েছে।"
        : "ফলাফল অপ্রকাশিত রাখা হয়েছে।",
  });
}
