// Checks that every agent skill a package ships is installable:
// - each skill lives at packages/<package>/skills/<name>/SKILL.md, with a frontmatter `name` equal to <name>
//   and a `description`, and no two packages ship a skill with the same name;
// - the package publishes its skills folder (`files` includes "skills"), so `skills sync` finds it in node_modules;
// - skills.sh.json lists each package's skills folder, and nothing else, so `skills add usedix-dev/usedix-packages`
//   finds it on GitHub.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? process.cwd();
const problems = [];
const readJson = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
const subdirectories = (path) =>
  existsSync(join(root, path))
    ? readdirSync(join(root, path), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
    : [];

const skillFolders = [];
const skillNames = new Map();
for (const pkg of subdirectories("packages")) {
  const skillsDir = `packages/${pkg}/skills`;
  const skills = subdirectories(skillsDir);
  if (skills.length === 0) continue;
  skillFolders.push(`./${skillsDir}`);

  const manifest = readJson(`packages/${pkg}/package.json`);
  if (!manifest.private && !(manifest.files ?? []).includes("skills")) {
    problems.push(
      `packages/${pkg}/package.json: "files" must include "skills" so the skills ship to npm`,
    );
  }

  for (const skill of skills) {
    const path = `${skillsDir}/${skill}/SKILL.md`;
    if (!existsSync(join(root, path))) {
      problems.push(`${skillsDir}/${skill}: missing SKILL.md`);
      continue;
    }
    const [, frontmatter = ""] =
      /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(join(root, path), "utf8")) ?? [];
    const field = (key) => new RegExp(`^${key}:\\s*(.+)$`, "m").exec(frontmatter)?.[1]?.trim();
    if (field("name") !== skill)
      problems.push(`${path}: frontmatter "name" must be "${skill}", its folder name`);
    if (!field("description")) problems.push(`${path}: frontmatter needs a "description"`);
    if (skillNames.has(skill))
      problems.push(`${path}: skill name "${skill}" is also used by ${skillNames.get(skill)}`);
    else skillNames.set(skill, path);
  }
}

const listed = existsSync(join(root, "skills.sh.json"))
  ? (readJson("skills.sh.json").paths ?? [])
  : [];
for (const folder of skillFolders.filter((folder) => !listed.includes(folder))) {
  problems.push(`skills.sh.json: "paths" must list "${folder}"`);
}
for (const entry of listed.filter((entry) => !skillFolders.includes(entry))) {
  problems.push(
    `skills.sh.json: "${entry}" is not a package skills folder with at least one skill`,
  );
}

if (problems.length > 0) {
  console.error(`Agent skill problems:\n${problems.map((problem) => `- ${problem}`).join("\n")}`);
  process.exit(1);
}
console.log(`Agent skills OK: ${[...skillNames.keys()].join(", ") || "none"}`);
