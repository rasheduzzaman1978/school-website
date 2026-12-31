import { proxyStudentInfo } from "@/lib/student-info-proxy";
export const dynamic = "force-dynamic";
// একসঙ্গে অনেক শিক্ষার্থীর আলাদা আলাদা এলোমেলো পিন তৈরি (Admin/শিক্ষক)
export const POST = (request) =>
  proxyStudentInfo(request, "/student-pin/bulk", { roles: ["admin", "teacher"] });
