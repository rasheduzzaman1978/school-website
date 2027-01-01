import { getResults } from "@/app/lib/data";
import ResultsCheck from "./ResultsCheck";
import { getViewerRole, canSeeUnpublishedResults } from "@/lib/viewer-role";
import { getResultPublishEntries } from "@/lib/result-publish";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "ফলাফল চেক করুন | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
  description:
    "নাম বা আইডি দিয়ে শিক্ষার্থীর প্রথম, দ্বিতীয় ও চূড়ান্ত/বার্ষিক মূল্যায়নের ফলাফল চেক করুন।",
};

export default async function ResultsCheckPage() {
  let results = [];
  let loadError = false;
  const role = await getViewerRole();
  const canSeeUnpublished = canSeeUnpublishedResults(role);
  const publishEntries = await getResultPublishEntries();
  try {
    results = await getResults(canSeeUnpublished);
  } catch {
    loadError = true;
  }
  return (
    <ResultsCheck
      results={results}
      loadError={loadError}
      publishEntries={publishEntries}
      canSeeUnpublished={canSeeUnpublished}
    />
  );
}
