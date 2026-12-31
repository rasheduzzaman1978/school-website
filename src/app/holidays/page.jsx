import InfoPage, { InfoImage } from "@/components/InfoPage";
import HolidayCalendar2027 from "@/components/HolidayCalendar2027";

export const metadata = {
  title: "ছুটির তালিকা ২০২৭ | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

export default function Page() {
  return (
    <InfoPage title="ছুটির তালিকা" subtitle="সরকারি প্রাথমিক বিদ্যালয়ের ছুটির তালিকা ২০২৭">
      <HolidayCalendar2027 />
      <h2 className="mb-3 mt-10 text-xl font-bold print:hidden">ছুটির তালিকা ২০২৬</h2>
      <div className="print:hidden">
        <InfoImage src="school_image/HolidayList2026.jpg" alt="ছুটির তালিকা ২০২৬" />
      </div>
    </InfoPage>
  );
}
