// বর্তমান শিক্ষাবর্ষ (সার্ভার-সাইড)। ডিফল্ট ২০২৬ — প্রমোশন না হওয়া পর্যন্ত
// ক্যালেন্ডারের বছর বদলালেও (যেমন ২০২৭ সালের জানুয়ারি) শিক্ষাবর্ষ ২০২৬-ই থাকবে।
// প্রমোশন শেষে Admin সেটিংস থেকে বদলে দেবেন।
import { DEFAULT_ACADEMIC_YEAR } from "@/lib/academic-year-default";

export { DEFAULT_ACADEMIC_YEAR };

export async function getCurrentAcademicYear() {
  try {
    const { authDb } = await import("@/lib/auth");
    const doc = await authDb
      .collection("app-settings")
      .findOne({ _id: "academic-year" });
    const year = Number(doc?.year);
    return Number.isInteger(year) && year >= 2000 && year <= 2100
      ? year
      : DEFAULT_ACADEMIC_YEAR;
  } catch (error) {
    console.error("Academic year read failed:", error);
    return DEFAULT_ACADEMIC_YEAR;
  }
}

export async function setCurrentAcademicYear(year, byName = "") {
  const { authDb } = await import("@/lib/auth");
  await authDb.collection("app-settings").updateOne(
    { _id: "academic-year" },
    { $set: { year, updatedAt: new Date(), updatedBy: byName || "" } },
    { upsert: true }
  );
  return year;
}

// বর্তমান শিক্ষাবর্ষ ডিফল্ট ২০২৬
