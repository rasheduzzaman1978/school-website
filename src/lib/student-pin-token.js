import crypto from "crypto";

// শিক্ষার্থীর পিন টোকেন যাচাই (শুধু সার্ভারে)। ব্যাকএন্ড একই চাবি দিয়ে
// HMAC স্বাক্ষর করে; চাবি কখনো ব্রাউজারে যায় না।
const secret = () => process.env.ADMIN_API_KEY || "school-pin-secret";
const b64url = (buf) =>
  Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export function verifyStudentToken(token) {
  if (!token || typeof token !== "string") return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = b64url(
    crypto.createHmac("sha256", secret()).update(payload).digest()
  );
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(
      Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString()
    );
    if (!data.sub || !data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

export const STUDENT_COOKIE = "student-pin-session";
