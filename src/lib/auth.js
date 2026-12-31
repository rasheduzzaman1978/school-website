import dns from "dns";

try { dns.setServers(["8.8.8.8", "8.8.4.4"]); } catch {}

import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt, username } from "better-auth/plugins";

const client = new MongoClient(process.env.MONGODB_URI);
// Do not top-level await connect(): in serverless functions a failed/slow
// connect at import time takes down every auth endpoint. The MongoDB
// driver connects lazily on first operation.
const baseURL = process.env.BETTER_AUTH_URL || "https://goyhatta-gps.netlify.app";
const db = client.db("school-website");
// ব্যবহারকারী ব্যবস্থাপনার জন্য (শুধু সার্ভারে, Admin যাচাইয়ের পর)
export const authDb = db;

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client
  }),

  // 🔥 ADD THIS (MOST IMPORTANT)
  trustedOrigins: [
    baseURL,
    "https://goyhatta-gps.netlify.app",
    "http://localhost:3000",
  ].filter(Boolean),

  emailAndPassword: {
    enabled: true,
    // সাধারণ নিবন্ধন বন্ধ: শিক্ষকের অ্যাকাউন্ট শুধু Admin তৈরি করবেন
    disableSignUp: true,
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