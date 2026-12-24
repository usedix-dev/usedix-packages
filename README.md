# usedix packages

Public, open-source TypeScript packages by usedix, ready to use in any project, published to npm under the `@usedix` scope.

## Packages

| Package                                   | What it does                                                                                                                                 | Docs                                                                                 |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| [`@usedix/rut`](packages/rut)             | Parse, validate and format Chilean RUTs: a zero-dependency core plus Standard Schema, Valibot, Zod and Joi adapters.                         | [English](packages/rut/README.md) · [Español](packages/rut/README.es.md)             |
| [`@usedix/public-id`](packages/public-id) | Generate, validate and type prefixed public IDs (`usr_2Vh8kQm4TzXa`): a zero-dependency core plus Standard Schema, Valibot and Zod adapters. | [English](packages/public-id/README.md) · [Español](packages/public-id/README.es.md) |

Every package is:

- **ESM only**, typed, and side-effect free.
- **Small**: each entry point has a size budget enforced in CI.
- **Documented** in English and Spanish, with an agent skill shipped inside the package.
- **Released with provenance** from this repository, with a changelog per package.

## Agent skills

A package can ship an [Agent Skill](https://agentskills.io) that teaches coding agents to use it. In a project that depends on the package, the [`skills` CLI](https://github.com/vercel-labs/skills) links every shipped skill from `node_modules`, matching the installed version:

```sh
npx skills sync
```

Or install one skill straight from this repository by its name. Always pass `--skill`: the repo also holds the skills its own maintainers use.

```sh
npx skills add usedix-dev/usedix-packages --skill usedix-rut
```

| Skill              | Package                                   |
| ------------------ | ----------------------------------------- |
| `usedix-rut`       | [`@usedix/rut`](packages/rut)             |
| `usedix-public-id` | [`@usedix/public-id`](packages/public-id) |

To add a skill to a package, put it at `packages/<package>/skills/<skill>/SKILL.md`, with a frontmatter `name` equal to `<skill>`, and include `"skills"` in the package's `files`. List the package's `skills` folder in [`skills.sh.json`](skills.sh.json) so `skills add` finds it, and add a row above. `pnpm lint` checks all of this.

## Development

Requires the Node.js version in [`.nvmrc`](.nvmrc) and the pnpm version in `package.json` (`packageManager`).

```sh
pnpm install
pnpm build        # build every package
pnpm test         # unit and type tests
pnpm test:pack    # tests against the packed tarball, as npm would publish it
pnpm typecheck
pnpm lint         # oxlint, plus the agent skill checks
pnpm format
```

`pnpm publint`, `pnpm attw` and `pnpm size-limit` check the published package shape, its types under each resolution mode, and its size budgets. CI runs all of them on every pull request.

## Contributing

Read [`CONTRIBUTING.md`](CONTRIBUTING.md) before you open an issue or a pull request: it covers when to open an issue first, changesets and pull request titles. Report vulnerabilities privately, as [`SECURITY.md`](SECURITY.md) explains. Each package's domain language lives in its own glossary: [`GLOSSARY-MAP.md`](GLOSSARY-MAP.md) lists them. Decisions live in [`docs/adr`](docs/adr), and the rules for coding agents in [`AGENTS.md`](AGENTS.md). [`llms.txt`](llms.txt) indexes the docs for agents.

## Releases

Changesets turns merged changesets into a version PR on `main`; merging it publishes to npm with provenance and a changelog per package. See [`.changeset/README.md`](.changeset/README.md).

## License

[MIT](LICENSE)
