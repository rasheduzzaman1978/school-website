import { NextResponse } from "next/server";
import { monthBreakdown, todayIsoDhaka } from "@/lib/holidays";
import { classIndex, classLabel } from "@/lib/classes";

export const dynamic = "force-dynamic";

// প্রকাশ্য অভিনন্দন: আগের মাসের সব কর্মদিবসে উপস্থিত শিক্ষার্থীরা,
// পরের পুরো মাসজুড়ে হোম ও শিক্ষার্থী পেজে সবাই দেখবেন।
// গোপনীয়তা: শুধু নাম, শ্রেণি ও শাখা — ছবি, আইডি, রোল, মোবাইল নয়।
export async function GET() {
  try {
    const today = todayIsoDhaka();
    const [year, month] = today.slice(0, 7).split("-").map(Number);
    const prev = new Date(Date.UTC(year, month - 2, 1));
    const prevYear = prev.getUTCFullYear();
    const prevMonth = prev.getUTCMonth() + 1;
    const monthKey = `${prevYear}-${String(prevMonth).padStart(2, "0")}`;

    const { authDb } = await import("@/lib/auth");
    const [docs, overrideDoc] = await Promise.all([
      authDb
        .collection("attendance")
        .find({ date: { $regex: `^${monthKey}-` } })
        .sort({ date: 1 })
        .toArray(),
      authDb
        .collection("app-settings")
        .findOne({ _id: `attendance-working-days-${monthKey}` }),
    ]);

    const overrideValue = Number(overrideDoc?.workingDays);
    const workingDays =
      Number.isInteger(overrideValue) && overrideValue >= 0 && overrideValue <= 31
        ? overrideValue
        : monthBreakdown(prevYear, prevMonth).workingDays.length;
    if (!workingDays || !docs.length)
      return NextResponse.json({
        success: true,
        show: false,
        month: monthKey,
        workingDays,
        students: [],
      });

    const byStudent = new Map();
    for (const doc of docs) {
      for (const rec of doc.records || []) {
        const id = String(rec.studentId || "");
        if (!id) continue;
        const entry =
          byStudent.get(id) ||
          {
            name: rec.name || "",
            className: classLabel(doc.className),
            section: doc.section || "",
            presentDates: new Set(),
            absent: 0,
          };
        if (rec.name) entry.name = rec.name;
        entry.className = classLabel(doc.className);
        entry.section = doc.section || "";
        if (rec.status === "present") entry.presentDates.add(doc.date);
        else if (rec.status === "absent") entry.absent += 1;
        byStudent.set(id, entry);
      }
    }

    const students = [...byStudent.values()]
      .filter(
        (s) => s.name && s.absent === 0 && s.presentDates.size >= workingDays
      )
      .map((s) => ({
        name: s.name,
        className: s.className,
        section: s.section === "প্রযোজ্য নয়" ? "" : s.section,
      }))
      .sort(
        (a, b) =>
          classIndex(a.className) - classIndex(b.className) ||
          a.section.localeCompare(b.section, "bn") ||
          a.name.localeCompare(b.name, "bn")
      );

    return NextResponse.json({
      success: true,
      show: students.length > 0,
      month: monthKey,
      workingDays,
      students,
    });
  } catch (error) {
    console.error("perfect-attendance failed:", error);
    return NextResponse.json({ success: true, show: false, students: [] });
  }
}
