import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session-role";
import { normalizeMobile, isValidMobile, MOBILE_ERROR_MESSAGE } from "@/lib/mobile";
import { SMC_TERM, SMC_SEED_MEMBERS } from "@/lib/smc";

export const dynamic = "force-dynamic";

// বিদ্যালয় ব্যবস্থাপনা কমিটির তথ্য frontend-এর ডেটাবেসে থাকে।
// দেখতে পারবেন শুধু Admin ও শিক্ষক; বদলাতে পারবেন শুধু Admin।
// মোবাইল নম্বর পাবলিক API-তে কখনো যাবে না।
async function getCollection() {
  const { authDb } = await import("@/lib/auth");
  return authDb.collection("smc-committee");
}

const bad = (message, status = 400) =>
  NextResponse.json({ success: false, message }, { status });

async function loadCommittee(col) {
  let doc = await col.findOne({ _id: "current" });
  if (!doc) {
    doc = {
      _id: "current",
      term: SMC_TERM,
      members: SMC_SEED_MEMBERS,
      seededAt: new Date(),
    };
    await col.updateOne({ _id: "current" }, { $setOnInsert: doc }, { upsert: true });
    doc = await col.findOne({ _id: "current" });
  }
  return {
    term: doc.term || SMC_TERM,
    members: Array.isArray(doc.members) ? doc.members : [],
    updatedAt: doc.updatedAt || null,
    updatedBy: doc.updatedBy || "",
  };
}

export async function GET(request) {
  const { error } = await requireRole(request, ["admin", "teacher"]);
  if (error) return error;
  const col = await getCollection();
  const committee = await loadCommittee(col);
  return NextResponse.json({ success: true, ...committee });
}

function sanitizeMembers(input) {
  if (!Array.isArray(input) || !input.length)
    return { error: "সদস্যদের তালিকা দিন।" };
  if (input.length > 50) return { error: "সর্বোচ্চ ৫০ জন সদস্য রাখা যাবে।" };
  const members = [];
  for (let i = 0; i < input.length; i++) {
    const m = input[i] || {};
    const name = String(m.name || "").trim();
    if (!name) return { error: `${i + 1} নম্বর সারিতে সদস্যের নাম দিন।` };
    const mobileRaw = String(m.mobile || "").trim();
    if (mobileRaw && !isValidMobile(mobileRaw))
      return { error: `${name}: ${MOBILE_ERROR_MESSAGE}` };
    members.push({
      name,
      fatherOrHusband: String(m.fatherOrHusband || "").trim(),
      address: String(m.address || "").trim(),
      mobile: mobileRaw ? normalizeMobile(mobileRaw) : "",
      category: String(m.category || "").trim(),
      designation: String(m.designation || "").trim(),
    });
  }
  return { members };
}

export async function PUT(request) {
  const { error, user } = await requireRole(request, ["admin"]);
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const { members, error: e } = sanitizeMembers(body.members);
  if (e) return bad(e);
  const term = {
    start: String(body.term?.start || SMC_TERM.start).trim() || SMC_TERM.start,
    end: String(body.term?.end || SMC_TERM.end).trim() || SMC_TERM.end,
    label:
      String(body.term?.label || "").trim() ||
      `${String(body.term?.start || SMC_TERM.start).trim()} – ${String(body.term?.end || SMC_TERM.end).trim()}`,
  };
  const col = await getCollection();
  await col.updateOne(
    { _id: "current" },
    {
      $set: {
        term,
        members,
        updatedAt: new Date(),
        updatedBy: user?.name || "",
      },
    },
    { upsert: true }
  );
  const committee = await loadCommittee(col);
  return NextResponse.json({
    success: true,
    ...committee,
    message: "বিদ্যালয় ব্যবস্থাপনা কমিটির তথ্য হালনাগাদ হয়েছে।",
  });
}
