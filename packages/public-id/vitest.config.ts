import { fileURLToPath } from "node:url";
import { defineConfig, type ViteUserConfig } from "vitest/config";

const src = fileURLToPath(new URL("./src/", import.meta.url));

const config: ViteUserConfig = defineConfig({
  resolve: {
    // Tests import the package by name, exactly as consumers do.
    // "@usedix/public-id" is src/index.ts and "@usedix/public-id/<name>" is src/<name>.ts.
    alias: [
      { find: /^@usedix\/public-id$/, replacement: `${src}index.ts` },
      { find: /^@usedix\/public-id\/(.+)$/, replacement: `${src}$1.ts` },
    ],
  },
  // The packed-artifact tests in test-pack/ run separately, after a build.
  test: { include: ["test/**/*.test.ts"] },
});

export default config;
