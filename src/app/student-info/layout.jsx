import { PermissionGuard } from "@/components/PermissionAlert";

export default function Layout({ children }) {
  return <PermissionGuard roles={["admin", "teacher"]}>{children}</PermissionGuard>;
}
