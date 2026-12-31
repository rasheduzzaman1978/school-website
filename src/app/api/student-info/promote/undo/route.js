import { proxyStudentInfo } from "@/lib/student-info-proxy";

export const dynamic = "force-dynamic";

export const POST = (request) =>
  proxyStudentInfo(request, "/student-info/promote/undo", { roles: ["admin"] });
