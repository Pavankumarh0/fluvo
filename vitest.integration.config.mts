import path from "node:path";
import { defineConfig } from "vitest/config";

/** Live provider tests — real API calls, small cost. Run: npm run test:integration */
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "server-only": path.resolve(import.meta.dirname, "tests/server-only-stub.ts"),
    },
  },
  test: { environment: "node", include: ["tests/integration/**/*.int.ts"], testTimeout: 120_000 },
});
