import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session-role";
import { resolveRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

// সনদপত্রের জন্য শিক্ষকদের স্বাক্ষর — শুধু Admin (লগইন ছাড়া কখনো নয়)।
export async function GET(request) {
  const { error } = await requireRole(request, ["admin"]);
  if (error) return error;
  const { authDb } = await import("@/lib/auth");
  const users = await authDb.collection("user").find({}).toArray();
  const teachers = users
    .filter((u) => ["admin", "teacher"].includes(resolveRole(u)))
    .map((u) => ({
      id: u.id || String(u._id),
      name: u.name,
      role: resolveRole(u),
      signature: u.signature || null,
    }));
  return NextResponse.json({ success: true, teachers });
}
