import CertificateGenerator from "@/components/CertificateGenerator";
import { PermissionGuard } from "@/components/PermissionAlert";

export const metadata = {
  title: "ছাড়পত্র",
};

export default function TransferPage() {
  return (
    <PermissionGuard roles={["admin"]}>
      <CertificateGenerator type="transfer" />
    </PermissionGuard>
  );
}
