import { PermissionGuard } from "@/components/PermissionAlert";

export const metadata = { title: "ভর্তি আবেদনের তালিকা" };

export default function Layout({ children }) {
  return <PermissionGuard roles={["admin"]}>{children}</PermissionGuard>;
}
