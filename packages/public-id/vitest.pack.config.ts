import { defineConfig, type ViteUserConfig } from "vitest/config";

// Tests the packed tarball as a consumer installs it. Run after `build`.
const config: ViteUserConfig = defineConfig({
  test: {
    include: ["test-pack/**/*.test.ts"],
    globalSetup: ["test-pack/unpack-tarball.ts"],
  },
});

export default config;
