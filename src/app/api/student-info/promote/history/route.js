import { proxyStudentInfo } from "@/lib/student-info-proxy";

export const dynamic = "force-dynamic";

export const GET = (request) =>
  proxyStudentInfo(request, "/student-info/promote/history", {
    roles: ["admin"],
  });
