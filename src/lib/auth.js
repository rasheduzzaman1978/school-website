import dns from "dns";

try { dns.setServers(["8.8.8.8", "8.8.4.4"]); } catch {}

import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

const client = new MongoClient(process.env.MONGODB_URI);
// Do not top-level await connect(): in serverless functions a failed/slow
// connect at import time takes down every auth endpoint. The MongoDB
// driver connects lazily on first operation.
const baseURL = process.env.BETTER_AUTH_URL || "https://goyhatta-gps.netlify.app";
const db = client.db("school-website");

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
      enabled: true,
      strategy: 'jwt',
      //max 7 days, but you can adjust as needed
       maxAge: 60 * 60 * 24 * 7, // 7 days
    }
  },
  // plugins: [
  //   jwt()
  // ],

  plugins: [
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