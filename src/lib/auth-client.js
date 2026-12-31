import { jwtClient, usernameClient, inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

// No baseURL: the client talks to /api/auth on the same origin it is
// served from (production, deploy previews and localhost all work).
export const authClient = createAuthClient({
  plugins: [
    jwtClient(),
    usernameClient(),
    inferAdditionalFields({
      user: {
        role: { type: "string" },
        disabled: { type: "boolean" },
        mobile: { type: "string" },
        mustChangePassword: { type: "boolean" },
      },
    }),
  ],
});
