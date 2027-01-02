// সাইটের মূল ঠিকানা (base URL) এক জায়গা থেকে ঠিক করা হয় —
// Google লগইনের redirect URI, পাসওয়ার্ড রিসেট ও ইমেইলের লিংক
// সব এখান থেকেই আসে, যাতে কোনোটাই localhost-এ আটকে না যায়।
//
// অগ্রাধিকার:
// 1. BETTER_AUTH_URL-এ স্পষ্ট (localhost নয়) ঠিকানা থাকলে সেটাই।
// 2. Vercel-এ চললে VERCEL_PROJECT_PRODUCTION_URL (না থাকলে VERCEL_URL)।
// 3. Netlify-তে চললে URL (না থাকলে DEPLOY_PRIME_URL / DEPLOY_URL)।
// 4. লোকাল ডেভেলপমেন্টে localhost যেমন আছে তেমনই থাকে।
//
// BETTER_AUTH_URL-এ localhost থাকলেও Vercel/Netlify-তে সেটি উপেক্ষা
// করা হয় — লোকাল .env ফাইল import করলে এই ভুলটাই হয় এবং Google
// "redirect_uri_mismatch" দেখায়।

// প্রধান ঠিকানা Vercel (2027-01-02 থেকে); Netlify ঠিকানাও trustedOrigins-এ আছে
const FALLBACK_BASE_URL = "https://goyhatta-mgps.vercel.app";

function normalizeUrl(value) {
  if (!value || typeof value !== "string") return null;
  let url = value.trim();
  if (!url) return null;
  // পুরনো সাইটের নাম থাকলে নতুন নামে বদলে দেওয়া হয়
  url = url.replace("goyhatta-gps.netlify.app", "goyhatta-mgps.netlify.app");
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  try {
    const parsed = new URL(url);
    return parsed.origin;
  } catch {
    return null;
  }
}

function isLocalUrl(url) {
  if (!url) return false;
  try {
    const { hostname } = new URL(url);
    return (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "::1" ||
      hostname.endsWith(".local")
    );
  } catch {
    return false;
  }
}

function isHosted() {
  return Boolean(
    process.env.VERCEL ||
      process.env.VERCEL_URL ||
      process.env.VERCEL_PROJECT_PRODUCTION_URL ||
      process.env.NETLIFY ||
      process.env.DEPLOY_PRIME_URL ||
      process.env.DEPLOY_URL
  );
}

function hostedBaseUrl() {
  // Vercel: production ঠিকানাই Google-এ নিবন্ধিত, তাই preview
  // deployment থেকেও Google লগইন production-এ ফিরে আসবে।
  const vercel =
    normalizeUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
    normalizeUrl(process.env.VERCEL_URL);
  if (vercel && !isLocalUrl(vercel)) return vercel;

  // Netlify: URL = মূল সাইটের ঠিকানা, DEPLOY_PRIME_URL = এই deploy-এর ঠিকানা
  const netlify =
    normalizeUrl(process.env.URL) ||
    normalizeUrl(process.env.DEPLOY_PRIME_URL) ||
    normalizeUrl(process.env.DEPLOY_URL);
  if (netlify && !isLocalUrl(netlify)) return netlify;

  return null;
}

export function getSiteBaseUrl() {
  const explicit = normalizeUrl(process.env.BETTER_AUTH_URL);

  // স্পষ্ট production ঠিকানা দেওয়া থাকলে সেটাই সবার আগে
  if (explicit && !isLocalUrl(explicit)) return explicit;

  const hosted = hostedBaseUrl();
  if (hosted) return hosted;

  // হোস্টিংয়ে চললেও ঠিকানা পাওয়া না গেলে localhost কখনোই নয়
  if (isHosted()) return FALLBACK_BASE_URL;

  // লোকাল ডেভেলপমেন্ট: localhost যেমন আছে তেমনই
  if (explicit) return explicit;
  if (process.env.NODE_ENV === "development") return "http://localhost:3000";
  return FALLBACK_BASE_URL;
}

export function getTrustedOrigins() {
  const origins = [
    getSiteBaseUrl(),
    "https://goyhatta-mgps.vercel.app",
    "https://goyhatta-mgps.netlify.app",
    "https://goyhatta-mgps-*-rasheduzzaman1978s-projects.vercel.app",
    "https://goyhatta-gps.netlify.app",
    "https://deploy-preview-*--goyhatta-mgps.netlify.app",
    "https://deploy-preview-*--goyhatta-gps.netlify.app",
    "http://localhost:3000",
    // এই deployment-এর নিজের ঠিকানা (preview হলেও)
    normalizeUrl(process.env.VERCEL_URL),
    normalizeUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL),
    normalizeUrl(process.env.DEPLOY_PRIME_URL),
    normalizeUrl(process.env.DEPLOY_URL),
    normalizeUrl(process.env.URL),
  ].filter(Boolean);
  return [...new Set(origins)];
}

// কোনো লিংকে localhost থেকে গেলে মূল ঠিকানা বসিয়ে দেওয়া হয়
// (পাসওয়ার্ড রিসেট ইমেইলের লিংকের জন্য বাড়তি সুরক্ষা)।
export function fixLocalhostUrl(url) {
  if (!url || typeof url !== "string") return url;
  const base = getSiteBaseUrl();
  if (isLocalUrl(base)) return url;
  try {
    const parsed = new URL(url);
    if (isLocalUrl(parsed.origin)) {
      return `${base}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    return url;
  }
  return url;
}
