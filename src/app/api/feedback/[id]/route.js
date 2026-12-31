import { proxyStudentInfo } from "@/lib/student-info-proxy";

export const dynamic = "force-dynamic";

export const DELETE = async (request, { params }) => {
  const { id } = await params;
  return proxyStudentInfo(request, `/feedback/${id}`, { roles: ["admin"] });
};
