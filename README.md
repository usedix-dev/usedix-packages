# usedix packages

Public, open-source TypeScript packages for identifiers and data specific to Chile, published to npm under the `@usedix` scope.

## Packages

| Package                       | What it does                                                                                                         | Docs                                                                     |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [`@usedix/rut`](packages/rut) | Parse, validate and format Chilean RUTs: a zero-dependency core plus Standard Schema, Valibot, Zod and Joi adapters. | [English](packages/rut/README.md) · [Español](packages/rut/README.es.md) |

Every package is:

- **ESM only**, typed, and side-effect free.
- **Small**: each entry point has a size budget enforced in CI.
- **Documented** in English and Spanish, with an agent skill shipped inside the package.
- **Released with provenance** from this repository, with a changelog per package.

## Development

Requires the Node.js version in [`.nvmrc`](.nvmrc) and the pnpm version in `package.json` (`packageManager`).

```sh
pnpm install
pnpm build        # build every package
pnpm test         # unit and type tests
pnpm test:pack    # tests against the packed tarball, as npm would publish it
pnpm typecheck
pnpm lint
pnpm format
```

`pnpm publint`, `pnpm attw` and `pnpm size-limit` check the published package shape, its types under each resolution mode, and its size budgets. CI runs all of them on every pull request.

## Contributing

Read [`CONTRIBUTING.md`](CONTRIBUTING.md) before you open an issue or a pull request: it covers when to open an issue first, changesets and pull request titles. Report vulnerabilities privately, as [`SECURITY.md`](SECURITY.md) explains. Domain language lives in [`GLOSSARY.md`](GLOSSARY.md), decisions in [`docs/adr`](docs/adr), and the rules for coding agents in [`AGENTS.md`](AGENTS.md). [`llms.txt`](llms.txt) indexes the docs for agents.

## Releases

Changesets turns merged changesets into a version PR on `main`; merging it publishes to npm with provenance and a changelog per package. See [`.changeset/README.md`](.changeset/README.md).

## License

[MIT](LICENSE)
