import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests: the tracking math, experience data, and the data layer on a fresh SQLite file per test file.
// The synthetic-camera run in tests/e2e/ has its own config and is not part of `npm test`.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    exclude: ["tests/e2e/**", "node_modules/**"],
    setupFiles: ["tests/setup-env.ts"],
  },
});
