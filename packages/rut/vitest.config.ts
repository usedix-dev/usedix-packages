import { fileURLToPath } from "node:url";
import { defineConfig, type ViteUserConfig } from "vitest/config";

const config: ViteUserConfig = defineConfig({
  resolve: {
    // Tests import the package by name, exactly as consumers do.
    alias: { "@usedix/rut": fileURLToPath(new URL("./src/index.ts", import.meta.url)) },
  },
  // The packed-artifact tests in test-pack/ run separately, after a build.
  test: { include: ["test/**/*.test.ts"] },
});

export default config;
