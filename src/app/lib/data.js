const API_URL =
  process.env.SERVER_API_URL || "http://localhost:8000";

export const getResults = async () => {
  const res = await fetch(`${API_URL}/results`, {
    cache: "no-store",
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
  });

  if (!res.ok) {
    throw new Error("ফলাফলের তথ্য আনা যায়নি।");
  }

  return res.json();
};
