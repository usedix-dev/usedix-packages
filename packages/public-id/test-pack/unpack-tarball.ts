import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    /** A consumer with the packed @usedix/public-id and every optional peer installed. */
    consumerDir: string;
    /** A consumer with the packed @usedix/public-id alone: no schema library installed. */
    bareConsumerDir: string;
  }
}

const packageDir = fileURLToPath(new URL("..", import.meta.url));

function extract(tarball: string, consumerDir: string): string {
  const installDir = join(consumerDir, "node_modules", "@usedix", "public-id");
  mkdirSync(installDir, { recursive: true });
  execFileSync("tar", ["-xzf", tarball, "-C", installDir, "--strip-components=1"]);
  return installDir;
}

/**
 * Packs the built package and unpacks the tarball into two throwaway consumers, so tests see
 * exactly what npm would publish. One also gets the optional peers (the schema libraries),
 * linked from the workspace, as a consumer using an adapter would; the other gets none.
 * Extracting is enough while the package has no runtime dependencies.
 */
export default function setup(project: TestProject): () => void {
  const root = mkdtempSync(join(tmpdir(), "usedix-public-id-pack-"));
  const tarballDir = join(root, "tarball");
  mkdirSync(tarballDir);

  execFileSync("pnpm", ["pack", "--pack-destination", tarballDir], {
    cwd: packageDir,
    stdio: ["ignore", "ignore", "inherit"],
  });
  const [tarball] = readdirSync(tarballDir).filter((name) => name.endsWith(".tgz"));
  if (tarball === undefined) throw new Error("pnpm pack produced no tarball");

  const bareConsumerDir = join(root, "bare-consumer");
  extract(join(tarballDir, tarball), bareConsumerDir);

  const consumerDir = join(root, "consumer");
  const installDir = extract(join(tarballDir, tarball), consumerDir);
  const { peerDependencies = {} } = JSON.parse(
    readFileSync(join(installDir, "package.json"), "utf8"),
  ) as { peerDependencies?: Record<string, string> };
  for (const peer of Object.keys(peerDependencies)) {
    const target = join(consumerDir, "node_modules", peer);
    mkdirSync(join(target, ".."), { recursive: true });
    symlinkSync(realpathSync(join(packageDir, "node_modules", peer)), target, "dir");
  }

  project.provide("consumerDir", consumerDir);
  project.provide("bareConsumerDir", bareConsumerDir);
  return () => rmSync(root, { recursive: true, force: true });
}
