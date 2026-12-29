import InfoPage, { InfoImage } from "@/components/InfoPage";

export const metadata = {
  title: "এসএমসি সভাপতিদের তালিকা | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

export default function Page() {
  return (
    <InfoPage title="এসএমসি সভাপতিদের তালিকা" subtitle="গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়ের এস.এম.সি. সভাপতিদের তালিকা">
      <InfoImage src="school_image/smc-shovapoti-list.jpg" alt="এসএমসি সভাপতিদের তালিকা" />
    </InfoPage>
  );
}
