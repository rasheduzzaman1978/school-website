import { proxyStudentInfo } from "@/lib/student-info-proxy";

export const dynamic = "force-dynamic";

// ফলাফল bulk আমদানি: লগইন করা ব্যবহারকারীই কেবল পারবেন (সেশন যাচাই প্রক্সিতে)
export const POST = (request) => proxyStudentInfo(request, "/results/bulk");
