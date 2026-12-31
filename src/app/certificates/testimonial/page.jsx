import CertificateGenerator from "@/components/CertificateGenerator";
import { PermissionGuard } from "@/components/PermissionAlert";

export const metadata = {
  title: "প্রশংসাপত্র | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
};

export default function TestimonialPage() {
  return (
    <PermissionGuard roles={["admin"]}>
      <CertificateGenerator type="testimonial" />
    </PermissionGuard>
  );
}
