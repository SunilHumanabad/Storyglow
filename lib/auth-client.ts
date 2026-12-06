import { createAuthClient } from "better-auth/react";

/** The browser side of creator accounts. It calls the rate-limited `/api/auth` routes on this site. */
export const authClient = createAuthClient();
