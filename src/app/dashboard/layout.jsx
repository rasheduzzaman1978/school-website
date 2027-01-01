import { PermissionGuard } from "@/components/PermissionAlert";

export const metadata = { title: "ড্যাশবোর্ড" };

export default function Layout({ children }) {
  return <PermissionGuard roles={["admin", "teacher", "student", "pending", "disabled"]}>{children}</PermissionGuard>;
}
