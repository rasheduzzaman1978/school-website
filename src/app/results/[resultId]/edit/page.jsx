import { headers } from "next/headers";
import { getResultById } from "@/app/lib/data";
import { resolveRole } from "@/lib/roles";
import { lastUpdatedText } from "@/lib/audit";
import EditResultForm from "./EditResultForm";

const ResultEditPage = async ({ params }) => {
  const { resultId } = await params;
  let includeUnpublished = false;
  try {
    const { auth } = await import("@/lib/auth");
    const session = await auth.api.getSession({ headers: await headers() });
    includeUnpublished = ["admin", "teacher"].includes(resolveRole(session?.user));
  } catch {}
  const result = await getResultById(resultId, includeUnpublished);
  const auditText = includeUnpublished ? lastUpdatedText(result) : null;

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-1">ফলাফল সম্পাদনা করুন</h2>
      <p className="mb-6 text-sm text-slate-500">
        {auditText || "শেষ হালনাগাদের তথ্য এখনো নেই (এখন থেকে প্রতিটি হালনাগাদে নাম, তারিখ ও সময় থাকবে)।"}
      </p>
      <EditResultForm result={result} />
    </div>
  );
};

export default ResultEditPage;
