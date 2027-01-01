// প্রমোশন চালু/বন্ধ সুইচ (সার্ভার-সাইড)। ডিফল্ট: বন্ধ (locked)।
// বার্ষিক পরীক্ষার পর Admin চালু করবেন, কাজ শেষে আবার বন্ধ করবেন।
export const PROMOTION_LOCKED_MESSAGE =
  "প্রমোশন বার্ষিক পরীক্ষার পর চালু হবে";

export async function isPromotionEnabled() {
  try {
    const { authDb } = await import("@/lib/auth");
    const doc = await authDb
      .collection("app-settings")
      .findOne({ _id: "promotion" });
    return doc?.enabled === true;
  } catch (error) {
    console.error("Promotion settings read failed:", error);
    return false; // পড়া না গেলে নিরাপদে বন্ধ ধরা হবে
  }
}

export async function setPromotionEnabled(enabled, byName = "") {
  const { authDb } = await import("@/lib/auth");
  await authDb.collection("app-settings").updateOne(
    { _id: "promotion" },
    {
      $set: {
        enabled: enabled === true,
        updatedAt: new Date(),
        updatedBy: byName || "",
      },
    },
    { upsert: true }
  );
  return enabled === true;
}
