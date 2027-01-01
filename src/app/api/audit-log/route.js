import { proxyStudentInfo } from "@/lib/student-info-proxy";

export const dynamic = "force-dynamic";

// অডিট ইতিহাস: শুধু Admin
export const GET = (request) =>
  proxyStudentInfo(request, "/audit-log", { roles: ["admin"] });
