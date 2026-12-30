import CertificateGenerator from "@/components/CertificateGenerator";

export const metadata = {
  title: "প্রত্যয়নপত্র | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

export default function CertificatePage() {
  return <CertificateGenerator type="certificate" />;
}
