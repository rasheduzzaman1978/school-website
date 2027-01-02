import dns from "dns";

try { dns.setServers(["8.8.8.8", "8.8.4.4"]); } catch {}

import { betterAuth } from "better-auth";
import { MongoClient, ObjectId } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt, username } from "better-auth/plugins";
import { fixLocalhostUrl, getSiteBaseUrl, getTrustedOrigins } from "./site-url";

const client = new MongoClient(process.env.MONGODB_URI);
// Do not top-level await connect(): in serverless functions a failed/slow
// connect at import time takes down every auth endpoint. The MongoDB
// driver connects lazily on first operation.
// মূল ঠিকানা site-url.js থেকে আসে: BETTER_AUTH_URL-এ localhost
// থাকলেও Vercel/Netlify-তে আসল ঠিকানা নিজে থেকেই বসে, যাতে
// Google লগইনে redirect_uri_mismatch না হয়।
const baseURL = getSiteBaseUrl();
const db = client.db("school-website");
// ব্যবহারকারী ব্যবস্থাপনার জন্য (শুধু সার্ভারে, Admin যাচাইয়ের পর)
export const authDb = db;

// পাসওয়ার্ড রিসেট ইমেইল (Resend API)। RESEND_API_KEY না থাকলে ইমেইল যাবে না।
async function sendResetPasswordEmail({ user, url: rawUrl }) {
  const url = fixLocalhostUrl(rawUrl);
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("[auth] RESEND_API_KEY নেই — পাসওয়ার্ড রিসেট ইমেইল পাঠানো যায়নি");
    return;
  }
  const from = process.env.NOTIFY_FROM || "গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয় <onboarding@resend.dev>";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [user.email],
      subject: "পাসওয়ার্ড রিসেট — গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়",
      text: `আসসালামু আলাইকুম ${user.name || ""},\n\nআপনার অ্যাকাউন্টের পাসওয়ার্ড বদলানোর অনুরোধ পাওয়া গেছে। নতুন পাসওয়ার্ড বসাতে নিচের লিংকে ক্লিক করুন (লিংকটি ১ ঘণ্টা কার্যকর থাকবে):\n\n${url}\n\nআপনি এই অনুরোধ না করে থাকলে ইমেইলটি উপেক্ষা করুন — আপনার পাসওয়ার্ড আগেরটাই থাকবে।`,
      html: `<div style="font-family:sans-serif;line-height:1.7;color:#1f2937"><p>আসসালামু আলাইকুম ${user.name || ""},</p><p>আপনার অ্যাকাউন্টের পাসওয়ার্ড বদলানোর অনুরোধ পাওয়া গেছে। নতুন পাসওয়ার্ড বসাতে নিচের বাটনে ক্লিক করুন। লিংকটি <b>১ ঘণ্টা</b> কার্যকর থাকবে।</p><p><a href="${url}" style="display:inline-block;background:#059669;color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:bold">নতুন পাসওয়ার্ড বসান</a></p><p>বাটন কাজ না করলে এই লিংকটি ব্রাউজারে বসান:<br><a href="${url}">${url}</a></p><p>আপনি এই অনুরোধ না করে থাকলে ইমেইলটি উপেক্ষা করুন — আপনার পাসওয়ার্ড আগেরটাই থাকবে।</p><p>— গয়হাট্টা মডেল সরকারি প্রাথমিক বিদ্যালয়</p></div>`,
    }),
  });
  if (!res.ok) {
    console.error("[auth] রিসেট ইমেইল পাঠাতে ব্যর্থ:", res.status);
  }
}

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client
  }),

  trustedOrigins: getTrustedOrigins(),

  emailAndPassword: {
    enabled: true,
    // সাধারণ নিবন্ধন বন্ধ: শিক্ষকের অ্যাকাউন্ট শুধু Admin তৈরি করবেন
    disableSignUp: true,
    // পাসওয়ার্ড ভুলে গেলে ইমেইলে রিসেট লিংক যাবে
    sendResetPassword: async ({ user, url }) => {
      await sendResetPasswordEmail({ user, url });
    },
    // ইমেইল লিংকে নতুন পাসওয়ার্ড বসালে বাধ্যতামূলক বদলের শর্তও সরে যাবে
    onPasswordReset: async ({ user }) => {
      try {
        const ids = [user.id];
        if (ObjectId.isValid(String(user.id))) ids.push(new ObjectId(String(user.id)));
        await db.collection("user").updateOne(
          { $or: [{ id: user.id }, { _id: { $in: ids } }] },
          { $set: { mustChangePassword: false, updatedAt: new Date() } }
        );
      } catch (error) {
        console.error("[auth] পাসওয়ার্ড রিসেটের পর পতাকা সরানো যায়নি:", error);
      }
    },
    resetPasswordTokenExpiresIn: 60 * 60, // ১ ঘণ্টা
    revokeSessionsOnPasswordReset: true,
  },

  // Google দিয়ে ঢুকলে একই (যাচাইকৃত) ইমেইলের বিদ্যমান অ্যাকাউন্টের
  // সঙ্গে যুক্ত হবে — যেমন Admin-এর ggps1929@gmail.com অ্যাকাউন্ট,
  // ফলে তাঁর admin ভূমিকা 그대로 থাকবে।
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
    },
  },

  databaseHooks: {
    user: {
      create: {
        // Better Auth দিয়ে নতুন তৈরি হওয়া প্রতিটি অ্যাকাউন্ট (যেমন
        // প্রথমবার Google দিয়ে ঢোকা) ডিফল্ট pending — Admin অনুমতি
        // না দিলে কোনো ক্ষমতা নেই। শিক্ষকের অ্যাকাউন্ট Admin সরাসরি
        // তৈরি করেন, তাই সেটি এই hook-এ পড়ে না।
        before: async (user) => ({
          data: { ...user, role: "pending", disabled: false },
        }),
      },
    },
  },

  user: {
    additionalFields: {
      // ভূমিকা: admin / teacher / pending। পুরনো অ্যাকাউন্টে এই ঘর নেই,
      // সেটিকে admin ধরা হয় (src/lib/roles.js) যাতে Admin আটকে না যান।
      // নতুন অ্যাকাউন্ট ডিফল্ট pending — অনুমতি ছাড়া কোনো ক্ষমতা নেই।
      role: {
        type: "string",
        required: false,
        defaultValue: "pending",
        input: false,
      },
      disabled: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      // সহকারী শিক্ষকের মোবাইল নম্বর (লগইনের username হিসেবেও থাকে)
      mobile: {
        type: "string",
        required: false,
        input: false,
      },
      mustChangePassword: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      // শিক্ষার্থী ভূমিকার অ্যাকাউন্ট (Google/ইমেইল) কোন শিক্ষার্থীর
      // আইডির সঙ্গে যুক্ত — শুধু Admin বসাতে/বদলাতে পারেন।
      linkedStudentId: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },

  socialProviders:
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            redirectURI: `${baseURL}/api/auth/callback/google`,
          },
        }
      : {},
  session: {
    cookieCache: {
      enabled: false,
      strategy: 'jwt',
      //max 7 days, but you can adjust as needed
       maxAge: 60 * 60 * 24 * 7, // 7 days
    }
  },
  // plugins: [
  //   jwt()
  // ],

  plugins: [
  // শিক্ষক মোবাইল নম্বর (username) + পাসওয়ার্ডে লগইন; Admin ইমেইলেও পারবেন
  username(),
  jwt({
    jwt: {
      definePayload: ({ user }) => ({
        id: user.id,
        email: user.email,
        name: user.name,
      }),
    },
  }),
],

  // 🔥 recommended
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL,
});

// optional
process.on('SIGTERM', async () => {
  await client.close();
});