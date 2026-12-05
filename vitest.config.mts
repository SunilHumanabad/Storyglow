import { defineConfig } from "vitest/config";

// Unit tests for the tracking math and experience data: plain TypeScript, no browser.
// The synthetic-camera run in tests/e2e/ has its own config and is not part of `npm test`.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    exclude: ["tests/e2e/**", "node_modules/**"],
  },
});
