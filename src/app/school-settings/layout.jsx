import { PermissionGuard } from "@/components/PermissionAlert";

export const metadata = { title: { absolute: "বিদ্যালয়ের তথ্য সেটিংস | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়" } };

export default function Layout({ children }) {
  return <PermissionGuard roles={["admin"]}>{children}</PermissionGuard>;
}
