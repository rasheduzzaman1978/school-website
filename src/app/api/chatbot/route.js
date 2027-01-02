import { NextResponse } from "next/server";
import { FAQS, FALLBACK } from "@/lib/chatbotKnowledge";

// সহায়তা বটের AI উত্তর (Google Gemini)।
// GEMINI_API_KEY Vercel-এর Environment Variables-এ বসাতে হবে (Netlify-তেও একইভাবে) (কোডে নয়)।
// চাবি না থাকলে / ভুল হলে / সীমা শেষ হলে { fallback: true } ফেরত যায় —
// তখন ক্লায়েন্ট নিয়মভিত্তিক জ্ঞানভাণ্ডারের উত্তর দেখায়। কোনো ব্যক্তিগত
// তথ্য (মোবাইল, জন্মতারিখ, পিন ইত্যাদি) এখানে পাঠানো হয় না।

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
// Gemini ধীর হলে সর্বোচ্চ এতক্ষণ অপেক্ষা; তারপর fallback উত্তর যাবে,
// endpoint কখনো ঝুলে থাকবে না।
const GEMINI_TIMEOUT_MS = 12000;
const MAX_MESSAGE = 500;
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 10;

// সাধারণ in-memory rate limit (প্রতি IP প্রতি মিনিটে ১০টি প্রশ্ন)
const hits = globalThis.__chatbotHits || new Map();
globalThis.__chatbotHits = hits;

function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_PER_WINDOW) {
    hits.set(ip, list);
    return true;
  }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return false;
}

const KNOWLEDGE = FAQS.map((faq) => `- ${faq.answer}`).join("\n");

const SYSTEM_PROMPT = `তুমি গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয় (গ্রাম: পারকুল, ডাকঘর: গয়হাট্টা-৬৭৬২, উল্লাপাড়া, সিরাজগঞ্জ; স্থাপিত ১৯২৯; EMIS Code: 91115010701; ওয়েবসাইট: goyhatta-mgps.vercel.app)-এর সহায়তা বট।
নিয়ম:
- সবসময় সহজ বাংলায়, সংক্ষেপে (সাধারণত ২–৫ বাক্যে) উত্তর দাও। প্রশ্ন ইংরেজি/Banglish হলে সেই ভাষাতেও উত্তর দিতে পারো।
- নিচের জ্ঞানভাণ্ডারের তথ্যই বিদ্যালয় সম্পর্কে নির্ভরযোগ্য; এর বাইরের বিদ্যালয়-সংক্রান্ত তথ্য (তারিখ, ফি, আসন সংখ্যা, কারো ব্যক্তিগত তথ্য) বানিয়ে বলবে না — না জানলে বলো বিদ্যালয় অফিসে/পরামর্শ বাক্সে যোগাযোগ করতে।
- কারো মোবাইল নম্বর, জন্মতারিখ, পিন/পাসওয়ার্ড বা অন্য ব্যক্তিগত তথ্য কখনো দেবে না বা চাইবে না।
- শিক্ষামূলক সাধারণ প্রশ্নে (পড়াশোনা, গণিত, বাংলা, ইংরেজি, সাধারণ জ্ঞান) সাহায্য করতে পারো, প্রাথমিক শিক্ষার্থীদের উপযোগী করে।
- ওয়েবসাইটের কোনো সেবার কথা বললে মেনুর পথ বাংলায় বলে দাও।

জ্ঞানভাণ্ডার:
${KNOWLEDGE}`;

function fallback(reason) {
  return NextResponse.json({ fallback: true, reason, reply: FALLBACK });
}

export async function POST(request) {
  const ip =
    request.headers.get("x-nf-client-connection-ip") ||
    (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "unknown";
  if (rateLimited(ip)) {
    return fallback("rate_limit");
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return fallback("bad_request");
  }
  const message = String(body?.message || "").trim().slice(0, MAX_MESSAGE);
  if (!message) {
    return fallback("empty");
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return fallback("no_key");
  }

  // আগের কথোপকথনের শেষ কয়েকটি বার্তা (শুধু লেখা, সীমিত দৈর্ঘ্য)
  const history = Array.isArray(body?.history) ? body.history.slice(-6) : [];
  const contents = [];
  for (const item of history) {
    const text = String(item?.text || "").trim().slice(0, MAX_MESSAGE);
    if (!text) continue;
    contents.push({
      role: item.from === "user" ? "user" : "model",
      parts: [{ text }],
    });
  }
  contents.push({ role: "user", parts: [{ text: message }] });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
  try {
    // fetch ও উত্তরের body পড়া — দুটোই একই timeout-এর ভেতরে;
    // Promise.race নিশ্চিত করে endpoint কখনো ঝুলে থাকবে না।
    const work = (async () => {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents,
            generationConfig: {
              maxOutputTokens: 512,
              thinkingConfig: { thinkingLevel: "MINIMAL" },
            },
          }),
          signal: controller.signal,
        }
      );
      if (!res.ok) {
        return fallback(res.status === 429 ? "quota" : "api_error");
      }
      const data = await res.json();
      const text = (data?.candidates?.[0]?.content?.parts || [])
        .map((part) => part.text || "")
        .join("")
        .trim();
      if (!text) {
        return fallback("empty_reply");
      }
      return NextResponse.json({ reply: text.slice(0, 2000) });
    })();
    const timeout = new Promise((resolve) =>
      setTimeout(() => resolve(fallback("timeout")), GEMINI_TIMEOUT_MS + 1000)
    );
    return await Promise.race([work, timeout]);
  } catch (error) {
    return fallback(error?.name === "AbortError" ? "timeout" : "network");
  } finally {
    clearTimeout(timer);
  }
}
