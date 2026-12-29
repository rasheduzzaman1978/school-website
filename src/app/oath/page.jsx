import InfoPage from "@/components/InfoPage";

export const metadata = {
  title: "শপথ বাক্য | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

export default function OathPage() {
  return (
    <InfoPage
      title="প্রাথমিক বিদ্যালয়ের শপথ বাক্য"
      subtitle="দৈনিক সমাবেশে শিক্ষার্থীদের শপথ"
    >
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-700 dark:bg-[#04122d] md:p-12">
        <h2 className="mb-6 text-center text-2xl font-extrabold text-green-700 dark:text-green-300">
          শপথ বাক্য
        </h2>
        <div className="space-y-5 text-lg leading-loose text-slate-700 dark:text-slate-200 md:text-xl">
          <p>
            আমি শপথ করিতেছি যে, মানুষের সেবায় সর্বদা নিজেকে নিয়োজিত
            রাখিব। দেশের প্রতি অনুগত থাকিব। দেশের একতা ও সংহতি বজায়
            রাখিবার জন্য সর্বদা সচেষ্ট থাকিব।
          </p>
          <p>
            হে মহান আল্লাহ/ মহান সৃষ্টিকর্তা, আমাকে শক্তি দিন, আমি যেন
            বাংলাদেশের সেবা করিতে পারি এবং বাংলাদেশকে একটি শক্তিশালি ও
            আদর্শ রাষ্ট্র হিসেবে গড়িয়া তুলিতে পারি।
          </p>
          <p className="font-bold">আমিন।</p>
        </div>
      </div>
    </InfoPage>
  );
}
