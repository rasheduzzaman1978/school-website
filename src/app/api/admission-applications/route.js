import { proxyStudentInfo } from "@/lib/student-info-proxy";

export const dynamic = "force-dynamic";

// ভর্তি আবেদনের তালিকা — শুধু লগইন করা ব্যবহারকারী (সেশন প্রক্সি + admin key)
export const GET = (request) =>
  proxyStudentInfo(request, "/admission-applications", { roles: ["admin"] });
