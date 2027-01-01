import { getResultById, getResults } from "@/app/lib/data";
import Marksheet from "./Marksheet";
import { getViewerRole, canSeeUnpublishedResults } from "@/lib/viewer-role";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "নম্বরপত্র | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

export default async function ResultDetailPage({ params }) {
  const { resultId } = await params;

  let current = null;
  let allResults = [];
  const role = await getViewerRole();
  const canSeeUnpublished = canSeeUnpublishedResults(role);
  try {
    [current, allResults] = await Promise.all([
      getResultById(resultId, canSeeUnpublished),
      getResults(canSeeUnpublished),
    ]);
  } catch {
    current = null;
  }

  if (!current || current.message) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-20 text-center">
        <p className="text-lg font-semibold text-slate-700 dark:text-slate-200">
          {current?.unpublished && current?.message
            ? current.message
            : "ফলাফল পাওয়া যায়নি। সার্ভার ঘুমিয়ে থাকলে একটু পরে আবার চেষ্টা করুন।"}
        </p>
      </div>
    );
  }

  return <Marksheet current={current} allResults={allResults} />;
}
