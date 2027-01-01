import { PermissionGuard } from "@/components/PermissionAlert";

export const metadata = { title: "বিদ্যালয়ের তথ্য সেটিংস" };

export default function Layout({ children }) {
  return <PermissionGuard roles={["admin"]}>{children}</PermissionGuard>;
}
