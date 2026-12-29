// ফলাফলের সার্ভার Render-এ ডিপ্লয় করা (goyhatta-gps-server)
const API_URL =
  process.env.SERVER_API_URL ||
  "https://goyhatta-gps-server.onrender.com";

export const getResults = async () => {
  const res = await fetch(`${API_URL}/results`, {
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
  });

  if (!res.ok) {
    throw new Error("ফলাফলের তথ্য আনা যায়নি।");
  }

  const data = await res.json();
  return Array.isArray(data) ? data : [];
};

export const getResultById = async (resultId) => {
  const res = await fetch(`${API_URL}/results/${resultId}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
  });

  if (!res.ok) {
    throw new Error("ফলাফলের তথ্য আনা যায়নি।");
  }

  return res.json();
};

// বিল্ড পুনরায় চেষ্টা
