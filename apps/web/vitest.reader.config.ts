import { defineConfig } from "vitest/config";

export default defineConfig({
  esbuild: { jsx: "automatic" },
  test: {
    include: ["src/reader-navigation.perf.tsx"],
    environment: "jsdom",
    testTimeout: 120000,
  },
});
