# Contributing

Thanks for helping. This repo publishes small, strict packages, so every change is discussed, tested and released with a changelog entry.

## Before you write code

- **Small fixes** (a typo, a broken link, an obvious one-line bug with a test): open a pull request directly.
- **Anything else** (a new function, option, subpath or package, a behaviour change, a refactor): open an issue first with the [bug report](https://github.com/usedix-dev/usedix-packages/issues/new?template=bug_report.yml) or [feature request](https://github.com/usedix-dev/usedix-packages/issues/new?template=feature_request.yml) form, and wait until the maintainer accepts it. New issues are labelled `needs-triage`; an accepted one moves to `ready-for-agent` or `ready-for-human`. A pull request for an issue that was never accepted may be closed.
- **Security problems** never go in a public issue: see [SECURITY.md](SECURITY.md).

Never paste a real person's RUT or other personal data in an issue, test or fixture. Use `generateRut()` from `@usedix/rut/generate` or a well-known example such as `12.345.678-5`.

## Issues written with AI

AI tools are welcome, but you answer for every word you submit:

- Write the issue in your own words, or read and edit every line the tool wrote. Delete anything you can't vouch for.
- Run every reproduction yourself and paste the real output, never output the tool predicted.
- Keep it short: the problem, the smallest reproduction, what you expected. Leave out generic advice and long summaries.
- Report one problem per issue, and only problems you have actually hit.

Issues that read as unreviewed AI output, or whose reproduction doesn't reproduce, are closed with `wontfix`.

## Making a change

The [README](README.md#development) lists the setup and the commands. Before you open a pull request:

1. Add or update tests that fail without your change. Tests go through each package's public API; the packed-artifact tests (`pnpm test:pack`) check what npm would publish.
2. Run `pnpm lint`, `pnpm format`, `pnpm typecheck`, `pnpm test` and `pnpm test:pack`. CI runs these and more on every pull request.
3. Add a changeset if the change touches what a package ships: run `pnpm changeset` and write one line for the changelog. See [`.changeset/README.md`](.changeset/README.md).
4. If the change adds or renames a package's agent skill, follow the layout in the [README](README.md#agent-skills).
5. Use the domain terms in the package's glossary, listed in [GLOSSARY-MAP.md](GLOSSARY-MAP.md), and respect the decisions in [`docs/adr`](docs/adr). Code, comments and docs are in English; a package README may also ship in Spanish.

## Pull requests

- **Title**: Conventional Commits, such as `fix(rut): accept lowercase k in formatRut` or `docs: fix a broken link`. The title becomes the squash commit on `main`, and CI checks it. Types: `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style`, `test`.
- **Description**: fill in the template: what changes, the evidence that it works, and the changeset.
- **Merging**: every required check must pass and every conversation be resolved. Pull requests are squash-merged by the maintainer.

CI on a pull request from a fork waits for the maintainer's approval before it runs.

## Coding agents

Agents working in this repo follow [AGENTS.md](AGENTS.md). [`llms.txt`](llms.txt) indexes the docs.
