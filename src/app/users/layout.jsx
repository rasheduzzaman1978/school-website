import { PermissionGuard } from "@/components/PermissionAlert";

export const metadata = { title: { absolute: "ব্যবহারকারী ব্যবস্থাপনা | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়" } };

export default function Layout({ children }) {
  return <PermissionGuard roles={["admin"]}>{children}</PermissionGuard>;
}
