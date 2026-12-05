import { defineConfig } from "vitest/config";

// The synthetic-camera check (`npm run test:e2e`). It needs Chrome and a production server:
// `npm run build && npx next start -p 3124` in another terminal.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/e2e/**/*.e2e.ts"],
    testTimeout: 120_000,
    hookTimeout: 600_000,
    silent: false, // always print the results table
  },
});
