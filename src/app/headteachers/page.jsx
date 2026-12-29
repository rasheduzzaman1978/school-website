import InfoPage, { InfoImage } from "@/components/InfoPage";

export const metadata = {
  title: "প্রধান শিক্ষকদের তালিকা | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

export default function Page() {
  return (
    <InfoPage title="প্রধান শিক্ষকদের তালিকা" subtitle="গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ের প্রধান শিক্ষকদের তালিকা">
      <InfoImage src="school_image/head-teachers-list.jpg" alt="প্রধান শিক্ষকদের তালিকা" />
    </InfoPage>
  );
}
