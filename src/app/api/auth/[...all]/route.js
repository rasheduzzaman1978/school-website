import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

const handler = toNextJsHandler(auth);

async function withErrorJson(fn, request) {
  try {
    return await fn(request);
  } catch (error) {
    console.error("Auth handler error:", error);
    return Response.json(
      { message: "Auth server error", error: String(error?.message || error) },
      { status: 500 }
    );
  }
}

export const GET = (request) => withErrorJson(handler.GET, request);
export const POST = (request) => withErrorJson(handler.POST, request);
