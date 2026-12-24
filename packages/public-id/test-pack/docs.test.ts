import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, inject, it } from "vitest";

const installDir = join(inject("consumerDir"), "node_modules", "@usedix", "public-id");
const packed = (file: string): string => readFileSync(join(installDir, file), "utf8");

const manifest = JSON.parse(packed("package.json")) as {
  readonly exports: Record<string, unknown>;
  readonly peerDependencies: Record<string, string>;
};
const subpaths = Object.keys(manifest.exports).filter((subpath) => subpath !== "./package.json");
const readmes = { "README.md": packed("README.md"), "README.es.md": packed("README.es.md") };
const readmeEntries = Object.entries(readmes);

// The issue codes listed by issue #38, independent of the core's own type.
const ISSUE_CODES = ["invalid_type", "invalid_format", "unexpected_prefix"];

describe("the packed READMEs", () => {
  it("link the English and Spanish versions to each other", () => {
    const links = [
      ["README.md", "(./README.es.md)"],
      ["README.es.md", "(./README.md)"],
    ] as const;
    const unlinked = links.filter(([file, link]) => !readmes[file].includes(link));
    expect(unlinked).toEqual([]);
  });

  it.each(readmeEntries)(
    "%s documents every runtime export of every subpath",
    async (_name, readme) => {
      const undocumented: string[] = [];
      for (const subpath of subpaths) {
        const specifier =
          subpath === "." ? "@usedix/public-id" : `@usedix/public-id/${subpath.slice(2)}`;
        const url = import.meta.resolve(
          specifier,
          pathToFileURL(join(installDir, "..", "..", "consumer.mjs")),
        );
        const module = (await import(url)) as Record<string, unknown>;
        if (!readme.includes(`\`${specifier}\``)) undocumented.push(specifier);
        for (const name of Object.keys(module)) {
          if (!readme.includes(`\`${name}`)) undocumented.push(`${specifier} ${name}`);
        }
      }
      expect(undocumented).toEqual([]);
    },
  );

  it.each(readmeEntries)("%s documents every issue code", (_name, readme) => {
    expect(ISSUE_CODES.filter((code) => !readme.includes(`\`${code}\``))).toEqual([]);
  });

  it.each(readmeEntries)("%s states every peer dependency range", (_name, readme) => {
    const missing = Object.entries(manifest.peerDependencies).filter(
      ([peer, range]) => !readme.includes(`\`${peer}\` \`${range}\``),
    );
    expect(missing).toEqual([]);
  });

  it.each(readmeEntries)("%s lists every size budget as enforced", (_name, readme) => {
    const budgets = JSON.parse(
      readFileSync(new URL("../.size-limit.json", import.meta.url), "utf8"),
    ) as {
      readonly name: string;
      readonly limit: string;
    }[];
    const rows = readme.split("\n").filter((line) => line.startsWith("|"));
    // .size-limit.json names the root entry "@usedix/public-id (core)"; the table shows the specifier.
    const missing = budgets
      .filter(
        ({ name, limit }) =>
          !rows.some(
            (row) => row.includes(`\`${name.replace(" (core)", "")}\``) && row.includes(limit),
          ),
      )
      .map(({ name }) => name);
    expect(missing).toEqual([]);
  });

  it.each(readmeEntries)("%s shows how to point an agent at the shipped skill", (_name, readme) => {
    expect(readme).toContain("node_modules/@usedix/public-id/skills/usedix-public-id");
  });
});

describe("the packed agent skill", () => {
  const skillDir = "skills/usedix-public-id";
  const skill = (): string => packed(`${skillDir}/SKILL.md`);

  it("is in the tarball as a SKILL.md", () => {
    expect(existsSync(join(installDir, skillDir, "SKILL.md"))).toBe(true);
  });

  it("has the Agent Skills frontmatter: a valid name matching its folder and a description", () => {
    const [, frontmatter = ""] = /^---\n([\s\S]*?)\n---\n/.exec(skill()) ?? [];
    const name = /^name: (.+)$/m.exec(frontmatter)?.[1] ?? "";
    const description = /^description: (.+)$/m.exec(frontmatter)?.[1] ?? "";
    // Agent Skills: a name of lowercase words joined by hyphens, at most 64 characters,
    // equal to its folder's name, and a description of at most 1024 characters.
    expect({
      matchesFolder: name === basename(skillDir),
      nameIsValid: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) && name.length <= 64,
      descriptionIsValid: description.length > 0 && description.length <= 1024,
    }).toEqual({ matchesFolder: true, nameIsValid: true, descriptionIsValid: true });
  });

  it("steers agents to one registry and to publicIdSchema", () => {
    expect(["definePublicIds", "publicIdSchema"].filter((name) => !skill().includes(name))).toEqual(
      [],
    );
  });

  it("lists every issue code", () => {
    expect(ISSUE_CODES.filter((code) => !skill().includes(`\`${code}\``))).toEqual([]);
  });

  it("points at a README that ships next to it", () => {
    const [, target = "missing"] = /README at `([^`]+)`/.exec(skill()) ?? [];
    expect(existsSync(join(installDir, skillDir, target))).toBe(true);
  });
});

// Repo-level and not in the tarball, but it must keep linking the docs this suite checks.
describe("the repo's llms.txt", () => {
  const llms = readFileSync(new URL("../../../llms.txt", import.meta.url), "utf8");

  it("links the package's English and Spanish READMEs", () => {
    const expected = [
      "@usedix/public-id",
      "packages/public-id/README.md",
      "packages/public-id/README.es.md",
    ];
    expect(expected.filter((text) => !llms.includes(text))).toEqual([]);
  });
});
