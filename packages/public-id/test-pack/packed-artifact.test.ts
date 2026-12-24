import { spawnSync } from "node:child_process";
import { copyFileSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, inject, it } from "vitest";

const consumerDir = inject("consumerDir");
const bareConsumerDir = inject("bareConsumerDir");

// Imports `specifier` the way a module inside `dir` would resolve it.
function importFrom<T = Record<string, unknown>>(dir: string, specifier: string): Promise<T> {
  return import(import.meta.resolve(specifier, pathToFileURL(join(dir, "consumer.mjs"))));
}

interface PackedManifest {
  readonly exports: Record<string, { readonly default: string } | string>;
  readonly peerDependencies?: Record<string, string>;
}

const packedManifest = JSON.parse(
  readFileSync(
    createRequire(join(consumerDir, "consumer.mjs")).resolve("@usedix/public-id/package.json"),
    "utf8",
  ),
) as PackedManifest;

const peers = packedManifest.peerDependencies ?? {};

const runtimeExports = Object.entries(packedManifest.exports).filter(
  ([subpath]) => subpath !== "./package.json",
);

// "zod/mini" → "zod", "@scope/pkg/sub" → "@scope/pkg".
function packageNameOf(specifier: string): string {
  const parts = specifier.split("/");
  return parts.slice(0, specifier.startsWith("@") ? 2 : 1).join("/");
}

function specifierOf(subpath: string): string {
  return subpath === "." ? "@usedix/public-id" : `@usedix/public-id/${subpath.slice(2)}`;
}

const allSpecifiers = runtimeExports.map(([subpath]) => specifierOf(subpath));
// An adapter subpath is named after the peer it integrates ("./zod" for zod); every other
// subpath must work with no schema library installed.
const libraryFreeSpecifiers = runtimeExports
  .filter(([subpath]) => !Object.hasOwn(peers, subpath.slice(2)))
  .map(([subpath]) => specifierOf(subpath));
// The libraries the spec names, plus any declared peer, in case one is ever renamed.
const schemaLibraries = new Set(["zod", "valibot", ...Object.keys(peers)]);

// Imports `specifier` inside the consumer with every peer installed, and returns every
// specifier Node resolved along the way.
function resolutionsOf(specifier: string): string[] {
  // Run from inside the consumer, so @usedix/public-id resolves to the tarball, not the workspace.
  const recorder = join(consumerDir, "record-resolutions.mjs");
  copyFileSync(fileURLToPath(new URL("./record-resolutions.mjs", import.meta.url)), recorder);
  const run = spawnSync(process.execPath, [recorder, specifier], {
    cwd: consumerDir,
    encoding: "utf8",
  });
  if (run.status !== 0 || run.stderr !== "")
    throw new Error(`importing ${specifier} failed: ${run.stderr}`);
  const resolved = JSON.parse(run.stdout) as string[];
  if (!resolved.includes(specifier)) throw new Error(`the recorder missed ${specifier}`);
  return resolved;
}

describe("the packed @usedix/public-id", () => {
  it("runs the core from its root entry point", async () => {
    const core = await importFrom<typeof import("@usedix/public-id")>(
      bareConsumerDir,
      "@usedix/public-id",
    );
    const publicIds = core.definePublicIds({ user: "usr" });
    const id = publicIds.generate("user");
    expect(publicIds.parse(id)).toEqual({ success: true, value: { id, type: "user" } });
  });

  it.each(allSpecifiers)("loads %s with its peers installed", async (specifier) => {
    await expect(importFrom(consumerDir, specifier)).resolves.toBeTypeOf("object");
  });

  it.each(libraryFreeSpecifiers)("loads %s with no schema library installed", async (specifier) => {
    await expect(importFrom(bareConsumerDir, specifier)).resolves.toBeTypeOf("object");
  });

  it.each(libraryFreeSpecifiers)(
    "resolves no schema library when importing %s, even with them installed",
    (specifier) => {
      const resolved = resolutionsOf(specifier);
      expect(resolved.filter((name) => schemaLibraries.has(packageNameOf(name)))).toEqual([]);
    },
  );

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
