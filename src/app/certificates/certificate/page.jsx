import CertificateGenerator from "@/components/CertificateGenerator";
import { PermissionGuard } from "@/components/PermissionAlert";

export const metadata = {
  title: "প্রত্যয়নপত্র",
};

export default function CertificatePage() {
  return (
    <PermissionGuard roles={["admin"]}>
      <CertificateGenerator type="certificate" />
    </PermissionGuard>
  );
}
