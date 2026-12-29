import InfoPage, { InfoImage } from "@/components/InfoPage";

export const metadata = {
  title: "ক্যাচমেন্ট এলাকার ম্যাপ | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

export default function Page() {
  return (
    <InfoPage title="ক্যাচমেন্ট এলাকার ম্যাপ" subtitle="গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ের ক্যাচমেন্ট এলাকার ম্যাপ">
      <InfoImage src="school_image/cachment_map.jpg" alt="ক্যাচমেন্ট এলাকার ম্যাপ" />
    </InfoPage>
  );
}
