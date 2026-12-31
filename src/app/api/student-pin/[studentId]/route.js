import { proxyStudentInfo } from "@/lib/student-info-proxy";
export const dynamic = "force-dynamic";
// পিন বসানো/রিসেট: Admin ও সহকারী শিক্ষক; মোছা: শুধু Admin
export const PUT = async (request, { params }) => {
  const { studentId } = await params;
  return proxyStudentInfo(request, `/student-pin/${encodeURIComponent(studentId)}`, {
    roles: ["admin", "teacher"],
  });
};
export const GET = async (request, { params }) => {
  const { studentId } = await params;
  return proxyStudentInfo(
    request,
    `/student-pin/${encodeURIComponent(studentId)}/status`,
    { roles: ["admin", "teacher"] }
  );
};
export const DELETE = async (request, { params }) => {
  const { studentId } = await params;
  return proxyStudentInfo(request, `/student-pin/${encodeURIComponent(studentId)}`, {
    roles: ["admin"],
  });
};
