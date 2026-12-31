import { proxyStudentInfo } from "@/lib/student-info-proxy";

export const dynamic = "force-dynamic";

const path = async (params) =>
  `/student-info/${encodeURIComponent((await params).id)}`;

export const GET = async (request, { params }) =>
  proxyStudentInfo(request, await path(params));
export const PATCH = async (request, { params }) =>
  proxyStudentInfo(request, await path(params));
export const DELETE = async (request, { params }) =>
  proxyStudentInfo(request, await path(params), { roles: ["admin"] });
