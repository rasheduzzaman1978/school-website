import { jwtClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

// No baseURL: the client talks to /api/auth on the same origin it is
// served from (production, deploy previews and localhost all work).
// process.env.BETTER_AUTH_URL is not exposed to the browser anyway.
export const authClient = createAuthClient({
  plugins: [jwtClient()],
});
