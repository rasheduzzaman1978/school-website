import { proxyStudentInfo } from "@/lib/student-info-proxy";

export const dynamic = "force-dynamic";

// প্রাপ্ত পরামর্শ বার্তা — শুধু লগইন করা ব্যবহারকারী (সেশন প্রক্সি + admin key)
export const GET = (request) => proxyStudentInfo(request, "/feedback", { roles: ["admin"] });
