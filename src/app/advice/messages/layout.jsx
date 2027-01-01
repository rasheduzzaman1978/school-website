import { PermissionGuard } from "@/components/PermissionAlert";

export const metadata = { title: { absolute: "প্রাপ্ত পরামর্শ বার্তা | গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়" } };

export default function Layout({ children }) {
  return <PermissionGuard roles={["admin"]}>{children}</PermissionGuard>;
}
