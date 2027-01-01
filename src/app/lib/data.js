// ফলাফলের সার্ভার Render-এ ডিপ্লয় করা (goyhatta-gps-server)
const API_URL =
  process.env.SERVER_API_URL ||
  "https://goyhatta-gps-server.onrender.com";

// includeUnpublished=true শুধু শিক্ষক/Admin-এর জন্য (সার্ভার-সাইডে admin key
// দিয়ে); সাধারণ দর্শনার্থী/শিক্ষার্থী শুধু প্রকাশিত ফলাফল পাবেন।
export const getResults = async (includeUnpublished = false) => {
  const res = await fetch(`${API_URL}/results`, {
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
    headers:
      includeUnpublished && process.env.ADMIN_API_KEY
        ? { "x-admin-key": process.env.ADMIN_API_KEY }
        : {},
  });

  if (!res.ok) {
    throw new Error("ফলাফলের তথ্য আনা যায়নি।");
  }

  const data = await res.json();
  return Array.isArray(data) ? data : [];
};

export const getResultById = async (resultId, includeUnpublished = false) => {
  const res = await fetch(`${API_URL}/results/${resultId}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
    headers:
      includeUnpublished && process.env.ADMIN_API_KEY
        ? { "x-admin-key": process.env.ADMIN_API_KEY }
        : {},
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // অপ্রকাশিত হলে backend প্রকাশের বার্তা পাঠায়
    return data || { message: "ফলাফলের তথ্য আনা যায়নি।" };
  }

  return data;
};

// বিল্ড পুনরায় চেষ্টা
