import { spawnSync } from "node:child_process";
import { copyFileSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, inject, it } from "vitest";

const consumerDir = inject("consumerDir");
// A module inside the consumer: everything is resolved the way the consumer's code would.
const consumerModule = join(consumerDir, "consumer.mjs");
const consumerRequire = createRequire(consumerModule);

function importFromConsumer<T = Record<string, unknown>>(specifier: string): Promise<T> {
  return import(import.meta.resolve(specifier, pathToFileURL(consumerModule)));
}

interface PackedManifest {
  readonly exports: Record<string, { readonly default: string } | string>;
}

const packedManifest = JSON.parse(
  readFileSync(consumerRequire.resolve("@usedix/rut/package.json"), "utf8"),
) as PackedManifest;

const runtimeExports = Object.entries(packedManifest.exports).filter(
  ([subpath]) => subpath !== "./package.json",
);

function specifierOf(subpath: string): string {
  return subpath === "." ? "@usedix/rut" : `@usedix/rut/${subpath.slice(2)}`;
}

describe("the packed @usedix/rut", () => {
  it("runs the core from its root entry point", async () => {
    const core = await importFromConsumer<typeof import("@usedix/rut")>("@usedix/rut");
    expect(core.formatRut("123456785")).toBe("12.345.678-5");
  });

  it.each(runtimeExports.map(([subpath]) => specifierOf(subpath)))(
    "resolves and loads %s with no peer installed",
    async (specifier) => {
      await expect(importFromConsumer(specifier)).resolves.toBeTypeOf("object");
    },
  );

  it("loads no schema library when importing the core", () => {
    // Run from inside the consumer, so @usedix/rut resolves to the tarball, not the workspace.
    const recorder = join(consumerDir, "record-resolutions.mjs");
    copyFileSync(fileURLToPath(new URL("./record-resolutions.mjs", import.meta.url)), recorder);
    const run = spawnSync(process.execPath, [recorder, "@usedix/rut"], {
      cwd: consumerDir,
      encoding: "utf8",
    });
    expect(run.stderr).toBe("");
    expect(run.status).toBe(0);
    const resolved = JSON.parse(run.stdout) as string[];
    expect(resolved).toContain("@usedix/rut");
    expect(resolved.filter((specifier) => /^(?:zod|valibot|joi)(?:\/|$)/.test(specifier))).toEqual(
      [],
    );
  });

  it("has a size-limit budget for every runtime subpath", () => {
    const budgets = JSON.parse(
      readFileSync(new URL("../.size-limit.json", import.meta.url), "utf8"),
    ) as { readonly path: string }[];
    const budgeted = new Set(budgets.map((budget) => budget.path));
    const unbudgeted = runtimeExports
      .map(([, target]) => (typeof target === "string" ? target : target.default).slice(2))
      .filter((file) => !budgeted.has(file));
    expect(unbudgeted).toEqual([]);
  });
});
