import { proxyStudentInfo } from "@/lib/student-info-proxy";

export const dynamic = "force-dynamic";

// পরের অটো আইডি — শুধু লগইন করা Admin/শিক্ষক (সেশন প্রক্সি + admin key)
export const GET = (request) =>
  proxyStudentInfo(request, "/student-info/next-id", {
    roles: ["admin", "teacher"],
  });
