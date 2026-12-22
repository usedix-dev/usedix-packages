import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    /** A directory whose node_modules holds only the packed @usedix/rut tarball. */
    consumerDir: string;
  }
}

const packageDir = fileURLToPath(new URL("..", import.meta.url));

/**
 * Packs the built package and unpacks the tarball, alone, into a throwaway consumer's
 * node_modules, so tests see exactly what npm would publish and nothing from the workspace.
 * Extracting is enough while the package has no runtime dependencies.
 */
export default function setup(project: TestProject): () => void {
  const root = mkdtempSync(join(tmpdir(), "usedix-rut-pack-"));
  const tarballDir = join(root, "tarball");
  const consumerDir = join(root, "consumer");
  const installDir = join(consumerDir, "node_modules", "@usedix", "rut");
  mkdirSync(tarballDir);
  mkdirSync(installDir, { recursive: true });

  execFileSync("pnpm", ["pack", "--pack-destination", tarballDir], {
    cwd: packageDir,
    stdio: ["ignore", "ignore", "inherit"],
  });
  const [tarball] = readdirSync(tarballDir).filter((name) => name.endsWith(".tgz"));
  if (tarball === undefined) throw new Error("pnpm pack produced no tarball");
  execFileSync("tar", [
    "-xzf",
    join(tarballDir, tarball),
    "-C",
    installDir,
    "--strip-components=1",
  ]);

  project.provide("consumerDir", consumerDir);
  return () => rmSync(root, { recursive: true, force: true });
}
