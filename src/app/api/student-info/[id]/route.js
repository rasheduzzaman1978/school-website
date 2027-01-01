import { NextResponse } from "next/server";
import { proxyStudentInfo } from "@/lib/student-info-proxy";
import { getSessionUser, getStudentIdentity } from "@/lib/session-role";
import { resolveRole } from "@/lib/roles";
import { normalizeStudentId } from "@/lib/studentId";

export const dynamic = "force-dynamic";

const API_URL =
  process.env.SERVER_API_URL || "https://goyhatta-gps-server.onrender.com";

const path = async (params) =>
  `/student-info/${encodeURIComponent((await params).id)}`;

// শিক্ষক/Admin পুরো তথ্য পাবেন (proxy)। শিক্ষার্থী (পিন বা যুক্ত
// অ্যাকাউন্ট) শুধু নিজের আইডির নিরাপদ অংশ পাবেন — নম্বরপত্রে ছবির
// জন্য; অভিভাবকের মোবাইল/গ্রাম/জন্মতারিখ/মন্তব্য কখনো নয়।
export const GET = async (request, { params }) => {
  const id = (await params).id;
  const sessionUser = await getSessionUser(request);
  if (sessionUser && ["admin", "teacher"].includes(resolveRole(sessionUser))) {
    return proxyStudentInfo(request, await path(params));
  }
  const student = await getStudentIdentity(request, sessionUser);
  if (student) {
    if (normalizeStudentId(id) !== student.studentId) {
      return NextResponse.json(
        { success: false, message: "এই তথ্য দেখার অনুমতি আপনার নেই।" },
        { status: 403 }
      );
    }
    try {
      const res = await fetch(
        `${API_URL}/student-info/${encodeURIComponent(student.studentId)}`,
        {
          headers: process.env.ADMIN_API_KEY
            ? { "x-admin-key": process.env.ADMIN_API_KEY }
            : {},
          cache: "no-store",
        }
      );
      const data = await res.json().catch(() => null);
      const raw = data?.student || data?.data || data;
      if (!raw?.name) {
        return NextResponse.json(
          { success: false, message: "তথ্য পাওয়া যায়নি।" },
          { status: 404 }
        );
      }
      return NextResponse.json({
        success: true,
        student: {
          studentId: raw.studentId,
          name: raw.name,
          gender: raw.gender,
          fatherName: raw.fatherName,
          motherName: raw.motherName,
          currentClass: raw.currentClass,
          currentSection: raw.currentSection,
          currentRoll: raw.currentRoll,
          academicYear: raw.academicYear,
          photo: raw.photo || null,
        },
      });
    } catch {
      return NextResponse.json(
        { success: false, message: "সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না।" },
        { status: 502 }
      );
    }
  }
  return proxyStudentInfo(request, await path(params));
};
export const PATCH = async (request, { params }) =>
  proxyStudentInfo(request, await path(params));
export const DELETE = async (request, { params }) =>
  proxyStudentInfo(request, await path(params), { roles: ["admin"] });
