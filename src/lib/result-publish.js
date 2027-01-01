// ফলাফল প্রকাশের সেটিংস (সার্ভার-সাইড)। backend-এর সঙ্গে একই ডেটাবেসের
// app-settings collection-এ থাকে, যাতে পাবলিক API-তেও একই নিয়ম চলে।
import { resultPublishKey } from "@/lib/result-exams";

export async function getResultPublishEntries() {
  try {
    const { authDb } = await import("@/lib/auth");
    const doc = await authDb
      .collection("app-settings")
      .findOne({ _id: "result-publish" });
    return doc?.entries || {};
  } catch (error) {
    console.error("Result publish settings read failed:", error);
    return {};
  }
}

export async function setResultPublishEntry(
  { year, examName, published, publishAt, message },
  byName = ""
) {
  const { authDb } = await import("@/lib/auth");
  const key = resultPublishKey(year, examName);
  const entry = {
    year: Number(year),
    examName,
    published: published === true,
    publishAt: publishAt || null,
    message: message || "",
    updatedAt: new Date(),
    updatedBy: byName || "",
  };
  await authDb.collection("app-settings").updateOne(
    { _id: "result-publish" },
    { $set: { [`entries.${key}`]: entry, updatedAt: new Date() } },
    { upsert: true }
  );
  return entry;
}
