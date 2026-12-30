import { proxyStudentInfo } from "@/lib/student-info-proxy";

export const dynamic = "force-dynamic";

export const PATCH = async (request, { params }) => {
  const { id } = await params;
  return proxyStudentInfo(request, `/admission-applications/${id}`);
};

export const DELETE = async (request, { params }) => {
  const { id } = await params;
  return proxyStudentInfo(request, `/admission-applications/${id}`);
};
