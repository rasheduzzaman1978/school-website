import { getResultPublishEntries } from "@/lib/result-publish";
import {
  RESULT_EXAMS,
  isResultPublished,
  resultPublishMessage,
} from "@/lib/result-exams";
import { monthWorkingDays, monthBreakdown, todayIsoDhaka } from "@/lib/holidays";
import { normalizeMobile } from "@/lib/mobile";

const API_URL =
  process.env.SERVER_API_URL || "https://goyhatta-gps-server.onrender.com";

const adminHeaders = () =>
  process.env.ADMIN_API_KEY ? { "x-admin-key": process.env.ADMIN_API_KEY } : {};

// শিক্ষার্থীর ড্যাশবোর্ডের তথ্য — নিজের লগইন ও Admin প্রিভিউ দুই জায়গাতেই
// একই তথ্য। অভিভাবকের মোবাইল/গ্রাম/জন্মতারিখ এখানে আসে না।
export async function getStudentDashboardData(studentId) {
  const [infoRes, resultsRes] = await Promise.all([
    fetch(`${API_URL}/student-info/${encodeURIComponent(studentId)}`, {
      headers: adminHeaders(),
      cache: "no-store",
    }),
    fetch(`${API_URL}/results`, { cache: "no-store" }),
  ]);
  const infoData = await infoRes.json().catch(() => null);
  const raw = infoData?.student || infoData?.data || infoData;
  const profile =
    raw && raw.studentId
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
  if (!profile) return null;

  const resultsData = await resultsRes.json().catch(() => null);
  const all = Array.isArray(resultsData)
    ? resultsData
    : resultsData?.results || resultsData?.data || [];
  // backend public /results অপ্রকাশিত ফলাফল বাদ দেয়, তাই মেধাক্রমও
  // শুধু প্রকাশিত ফলাফলের ভিত্তিতেই হিসাব হয় — অপ্রকাশিতের মোট/ক্রম ফাঁস হয় না।
  const results = all
    .filter((r) => String(r.studentId) === String(studentId))
    .map((r) => {
      const group = all.filter(
        (x) =>
          x.className === r.className &&
          x.section === r.section &&
          String(x.academicYear) === String(r.academicYear) &&
          x.examName === r.examName
      );
      const total = Number(r.total) || 0;
      // সমান নম্বরে একই মেধাক্রম (নম্বরপত্রের হিসাবের মতোই)
      const meritPosition =
        group.filter((x) => (Number(x.total) || 0) > total).length + 1;
      return { ...r, meritPosition, meritCount: group.length };
    });

  // সম্মিলিত মেধাক্রম: কোনো শিক্ষাবর্ষে শিক্ষার্থীর ২ বা ৩ পরীক্ষার
  // প্রকাশিত ফলাফল থাকলে, ওই পরীক্ষাগুলোর সবকটিতে যাদের ফলাফল আছে
  // তাদের সর্বমোটের ভিত্তিতে (নম্বরপত্রের computeCombined-এর মতোই)।
  const combinedMerits = [];
  const years = [...new Set(results.map((r) => String(r.academicYear)))];
  for (const year of years) {
    const mine = results.filter((r) => String(r.academicYear) === year);
    const exams = [...new Set(mine.map((r) => r.examName))];
    if (exams.length < 2) continue;
    const base = mine[0];
    const group = all.filter(
      (x) =>
        x.className === base.className &&
        x.section === base.section &&
        String(x.academicYear) === year &&
        exams.includes(x.examName)
    );
    const totalsByStudent = new Map();
    for (const x of group) {
      const key = String(x.studentId);
      if (!totalsByStudent.has(key))
        totalsByStudent.set(key, { exams: new Set(), sum: 0 });
      const entry = totalsByStudent.get(key);
      if (!entry.exams.has(x.examName)) {
        entry.exams.add(x.examName);
        entry.sum += Number(x.total) || 0;
      }
    }
    const complete = [...totalsByStudent.entries()]
      .filter(([, v]) => v.exams.size === exams.length)
      .map(([id, v]) => ({ id, sum: v.sum }));
    const myEntry = complete.find((s) => s.id === String(studentId));
    if (!myEntry) continue;
    combinedMerits.push({
      academicYear: base.academicYear,
      className: base.className,
      section: base.section,
      examCount: exams.length,
      total: myEntry.sum,
      meritPosition:
        complete.filter((s) => s.sum > myEntry.sum).length + 1,
      meritCount: complete.length,
    });
  }

  // অপ্রকাশিত ফলাফল backend-ই বাদ দেয়; এখানে শুধু প্রকাশের বার্তা
  const publishEntries = await getResultPublishEntries();
  const noticeYears = [
    ...new Set(
      [profile.academicYear, new Date().getFullYear()]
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

  const attendance = await getStudentAttendanceSummary(studentId).catch(
    () => null
  );

  return { profile, results, combinedMerits, publishNotices, attendance };
}

// চলতি মাসের হাজিরার সারসংক্ষেপ (শিক্ষার্থীর নিজের পেজের হিসাবের মতোই)
export async function getStudentAttendanceSummary(studentId) {
  const { authDb } = await import("@/lib/auth");
  const m = new Date()
    .toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" })
    .slice(0, 7);
  const docs = await authDb
    .collection("attendance")
    .find({ date: { $regex: `^${m}-` }, "records.studentId": String(studentId) })
    .sort({ date: 1 })
    .toArray();
  let present = 0;
  let absent = 0;
  for (const d of docs) {
    const rec = (d.records || []).find(
      (r) => String(r.studentId) === String(studentId)
    );
    if (rec?.status === "present") present += 1;
    else if (rec?.status === "absent") absent += 1;
  }
  const [yy, mm] = m.split("-").map(Number);
  const { totalWorkingDays } = monthWorkingDays(yy, mm, todayIsoDhaka());
  const fullWorkingDays = monthBreakdown(yy, mm).workingDays.length;
  const overrideDoc = await authDb
    .collection("app-settings")
    .findOne({ _id: `attendance-working-days-${m}` });
  const overrideValue = Number(overrideDoc?.workingDays);
  const effectiveFullWorkingDays =
    Number.isInteger(overrideValue) && overrideValue >= 0 && overrideValue <= 31
      ? overrideValue
      : fullWorkingDays;
  return {
    month: m,
    present,
    absent,
    workingDays: totalWorkingDays,
    fullWorkingDays: effectiveFullWorkingDays,
    perfectAttendance:
      absent === 0 &&
      effectiveFullWorkingDays > 0 &&
      present >= effectiveFullWorkingDays,
    percent: totalWorkingDays
      ? Math.round((present / totalWorkingDays) * 100)
      : null,
  };
}

// Admin প্রিভিউর জন্য শিক্ষার্থী খোঁজা — শুধু নিরাপদ ক্ষেত্রগুলো ফেরত যায়।
// অভিভাবকের মোবাইল দিয়ে খুঁজলেও নম্বর উত্তরে ফেরত যায় না।
export async function searchStudentsForPreview({ q, className, section, roll, mobile }) {
  const res = await fetch(`${API_URL}/student-info`, {
    headers: adminHeaders(),
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  const list = Array.isArray(data) ? data : data?.students || data?.data || [];
  const norm = (v) =>
    String(v ?? "")
      .normalize("NFC")
      .replace(/য\u09bc/g, "য়")
      .replace(/ড\u09bc/g, "ড়")
      .trim()
      .toLowerCase();
  const query = norm(q);
  const mobileDigits = mobile ? normalizeMobile(mobile) : "";
  return list
    .filter((s) => {
      if (
        mobileDigits &&
        normalizeMobile(s.fatherMobile) !== mobileDigits &&
        normalizeMobile(s.motherMobile) !== mobileDigits
      )
        return false;
      if (query && !norm(s.name).includes(query)) return false;
      if (className && String(s.currentClass) !== className) return false;
      if (section && String(s.currentSection) !== section) return false;
      if (roll && String(s.currentRoll) !== String(roll)) return false;
      return true;
    })
    .slice(0, 30)
    .map((s) => ({
      studentId: s.studentId,
      name: s.name,
      currentClass: s.currentClass,
      currentSection: s.currentSection,
      currentRoll: s.currentRoll,
      academicYear: s.academicYear,
      photo: s.photo || null,
    }));
}
