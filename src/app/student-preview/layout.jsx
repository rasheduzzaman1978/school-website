import { PermissionGuard } from "@/components/PermissionAlert";

export const metadata = { title: { absolute: "শিক্ষার্থী ড্যাশবোর্ড দেখুন | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়" } };

export default function Layout({ children }) {
  return <PermissionGuard roles={["admin"]}>{children}</PermissionGuard>;
}
