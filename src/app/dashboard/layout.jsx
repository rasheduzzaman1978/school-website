import { PermissionGuard } from "@/components/PermissionAlert";

export const metadata = { title: { absolute: "ড্যাশবোর্ড | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়" } };

export default function Layout({ children }) {
  return <PermissionGuard roles={["admin", "teacher", "student", "pending", "disabled"]}>{children}</PermissionGuard>;
}
