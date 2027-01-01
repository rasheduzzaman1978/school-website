import { PermissionGuard } from "@/components/PermissionAlert";

export const metadata = { title: "প্রাপ্ত পরামর্শ বার্তা" };

export default function Layout({ children }) {
  return <PermissionGuard roles={["admin"]}>{children}</PermissionGuard>;
}
