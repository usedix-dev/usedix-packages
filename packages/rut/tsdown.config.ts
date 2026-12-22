import { readFileSync } from "node:fs";
import { defineConfig, type UserConfig } from "tsdown";

// One entry per runtime subpath in package.json `exports`: "." builds src/index.ts and
// "./<name>" builds src/<name>.ts, so adding a subpath only touches package.json.
const { exports } = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8"),
) as {
  exports: Record<string, unknown>;
};
const entry = Object.keys(exports)
  .filter((subpath) => subpath !== "./package.json")
  .map((subpath) => (subpath === "." ? "src/index.ts" : `src/${subpath.slice(2)}.ts`));

const config: UserConfig = defineConfig({
  entry,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  dts: true,
});

export default config;
