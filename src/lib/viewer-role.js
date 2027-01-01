// সার্ভার পেজে বর্তমান দর্শনার্থীর ভূমিকা (শিক্ষক/Admin অপ্রকাশিত ফলাফলও
// এন্ট্রি ও যাচাইয়ের জন্য দেখতে পারবেন)।
import { headers } from "next/headers";
import { getSessionUser } from "@/lib/session-role";
import { resolveRole } from "@/lib/roles";

export async function getViewerRole() {
  try {
    const user = await getSessionUser({ headers: await headers() });
    return resolveRole(user);
  } catch {
    return null;
  }
}

export const canSeeUnpublishedResults = (role) =>
  role === "admin" || role === "teacher";
