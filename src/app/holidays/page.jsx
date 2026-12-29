import InfoPage, { InfoImage } from "@/components/InfoPage";

export const metadata = {
  title: "ছুটির তালিকা ২০২৬ | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

export default function Page() {
  return (
    <InfoPage title="ছুটির তালিকা ২০২৬" subtitle="প্রাথমিক বিদ্যালয়ের ছুটির তালিকা ২০২৬">
      <InfoImage src="school_image/HolidayList2026.jpg" alt="ছুটির তালিকা ২০২৬" />
    </InfoPage>
  );
}
