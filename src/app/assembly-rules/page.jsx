import InfoPage, { InfoImage } from "@/components/InfoPage";

export const metadata = {
  title: "দৈনিক সমাবেশের নিয়মাবলি | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

const images = [
  "somabesh-rules/somabesh1.jpg",
  "somabesh-rules/somabesh2.jpg",
  "somabesh-rules/somabesh3.jpg",
  "somabesh-rules/somabesh4.jpg",
];

export default function AssemblyRulesPage() {
  return (
    <InfoPage
      title="দৈনিক সমাবেশের ধারাবাহিক নিয়মাবলি"
      subtitle="গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ের দৈনিক সমাবেশের নিয়ম"
    >
      <div className="space-y-8">
        {images.map((src, i) => (
          <InfoImage
            key={src}
            src={src}
            alt={`সমাবেশের নিয়মাবলি পৃষ্ঠা ${i + 1}`}
          />
        ))}
      </div>
    </InfoPage>
  );
}
