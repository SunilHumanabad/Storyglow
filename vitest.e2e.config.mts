import { defineConfig } from "vitest/config";

// The browser checks (`npm run test:e2e`): the synthetic camera and the creator's journey. They need Chrome and a
// production server on a fresh database, started in another terminal:
//   rm -f e2e.db* && export DATABASE_URL=file:e2e.db && npm run build && npx next start -p 3124
// The database goes through the process environment because a production server does not read .env.test.local.
// A fresh file also resets the sign-up limit (3 a minute from one address), which a second run within a minute hits.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/e2e/**/*.e2e.ts"],
    fileParallelism: false, // the camera checks' timing suffers when another browser suite loads the machine
    testTimeout: 120_000,
    hookTimeout: 600_000,
    silent: false, // always print the results table
  },
});
