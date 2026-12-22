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
    createRequire(join(consumerDir, "consumer.mjs")).resolve("@usedix/rut/package.json"),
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
  return subpath === "." ? "@usedix/rut" : `@usedix/rut/${subpath.slice(2)}`;
}

const allSpecifiers = runtimeExports.map(([subpath]) => specifierOf(subpath));
// An adapter subpath is named after the peer it integrates ("./zod" for zod); every other
// subpath must work with no schema library installed.
const libraryFreeSpecifiers = runtimeExports
  .filter(([subpath]) => !Object.hasOwn(peers, subpath.slice(2)))
  .map(([subpath]) => specifierOf(subpath));
// Subpaths a consumer opts into, for test data or unofficial helpers. Nothing else in the
// package may load them, and they don't load each other: ADR-0002 keeps even the
// generator off the experimental helpers.
const optInSubpaths = new Set(["./generate", "./experimental"]);
// The libraries the spec names, plus any declared peer, in case one is ever renamed.
const schemaLibraries = new Set(["zod", "valibot", "joi", ...Object.keys(peers)]);

// Imports `specifier` inside the consumer with every peer installed, and returns every
// specifier Node resolved along the way.
function resolutionsOf(specifier: string): string[] {
  // Run from inside the consumer, so @usedix/rut resolves to the tarball, not the workspace.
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

describe("the packed @usedix/rut", () => {
  it("runs the core from its root entry point", async () => {
    const core = await importFrom<typeof import("@usedix/rut")>(bareConsumerDir, "@usedix/rut");
    expect(core.formatRut("123456785")).toBe("12.345.678-5");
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

  it.each(allSpecifiers)("loads no other opt-in subpath when importing %s", (specifier) => {
    const others = [...optInSubpaths].filter((subpath) => specifierOf(subpath) !== specifier);
    const loaded = resolutionsOf(specifier).filter((name) =>
      others.some(
        (subpath) => name === specifierOf(subpath) || name.endsWith(`/${subpath.slice(2)}.js`),
      ),
    );
    expect(loaded).toEqual([]);
  });

  it("marks every export of @usedix/rut/experimental as @experimental and exempt from semver", async () => {
    const declarations = readFileSync(
      join(consumerDir, "node_modules", "@usedix", "rut", "dist", "experimental.d.ts"),
      "utf8",
    );
    // Each declared export with the doc comment right before it, if any.
    const documented = new Map(
      [
        ...declarations.matchAll(
          /(\/\*\*(?:(?!\*\/)[\s\S])*\*\/\s*)?export (?:declare )?\w+ (\w+)/g,
        ),
      ].map(([, doc = "", name = ""]) => [name, doc]),
    );
    const runtime = Object.keys(await importFrom(consumerDir, "@usedix/rut/experimental"));
    const undeclared = runtime.filter((name) => !documented.has(name));
    const unmarked = [...documented]
      .filter(([, doc]) => !(doc.includes("@experimental") && doc.includes("semver")))
      .map(([name]) => name);
    // A runtime export the regex cannot see (a re-export, say) counts as undeclared.
    expect({ undeclared, unmarked }).toEqual({ undeclared: [], unmarked: [] });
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
