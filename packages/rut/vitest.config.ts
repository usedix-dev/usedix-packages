import { fileURLToPath } from "node:url";
import { defineConfig, type ViteUserConfig } from "vitest/config";

const src = fileURLToPath(new URL("./src/", import.meta.url));

const config: ViteUserConfig = defineConfig({
  resolve: {
    // Tests import the package by name, exactly as consumers do.
    // "@usedix/rut" is src/index.ts and "@usedix/rut/<name>" is src/<name>.ts.
    alias: [
      { find: /^@usedix\/rut$/, replacement: `${src}index.ts` },
      { find: /^@usedix\/rut\/(.+)$/, replacement: `${src}$1.ts` },
    ],
  },
  // The packed-artifact tests in test-pack/ run separately, after a build.
  test: { include: ["test/**/*.test.ts"] },
});

export default config;
