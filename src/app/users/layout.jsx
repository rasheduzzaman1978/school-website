import { PermissionGuard } from "@/components/PermissionAlert";

export const metadata = { title: "ব্যবহারকারী ব্যবস্থাপনা" };

export default function Layout({ children }) {
  return <PermissionGuard roles={["admin"]}>{children}</PermissionGuard>;
}
