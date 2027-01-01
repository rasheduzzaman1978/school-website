import { PermissionGuard } from "@/components/PermissionAlert";

export const metadata = { title: "শিক্ষার্থী তথ্য" };

export default function Layout({ children }) {
  return <PermissionGuard roles={["admin", "teacher"]}>{children}</PermissionGuard>;
}
