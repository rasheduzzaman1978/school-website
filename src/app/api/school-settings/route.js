import { proxySchoolSettings } from "@/lib/school-settings-proxy";

export const dynamic = "force-dynamic";

export const GET = (request) => proxySchoolSettings(request, "/school-settings");
export const PUT = (request) => proxySchoolSettings(request, "/school-settings");
