# usedix-packages

Monorepo of public, open-source TypeScript packages published to npm under the `@usedix` scope. Everything in the repo (code, comments, docs, commits) is in English; package READMEs may also ship a Spanish version.

## Workflow

Work is issue-first:

1. **Discuss or file**: leave the working tree untouched. Get the maintainer's approval before creating or editing anything on GitHub, including issues, comments and labels.
2. **Implement**: start when the maintainer asks for it and the issue is labelled `ready-for-agent`. Small fixes, as defined in [CONTRIBUTING.md](CONTRIBUTING.md#before-you-write-code), need no issue.
3. **Before handing over**: follow [Making a change](CONTRIBUTING.md#making-a-change) for tests, checks and changesets.
4. **Second review**: `implement` reviews with the session's own model. If the change touches a package's public API or runtime behaviour, finish by suggesting that the maintainer run `code-review` against `main` in a fresh session, on the strongest model available in their tool.

## Git policy

Agents never run `git commit` or `git push`. The maintainer publishes all changes. `main` only accepts pull requests, so prepare changes locally and finish by suggesting one command that creates a branch, stages only the task's files and commits with a one-line Conventional Commits title, without `Co-Authored-By`:

```sh
git switch -c <branch> && git add <files> && git commit -m "<title>"
```

If the task's branch is already checked out, leave out `git switch`.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues on `usedix-dev/usedix-packages`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Multi-context: one `packages/<package>/GLOSSARY.md` per package, listed in `GLOSSARY-MAP.md`, and `docs/adr/` at the repo root, all created lazily. See `docs/agents/domain.md`.

### Installing skills

If a dependency ships its own skill, allow it through pnpm (`pnpm approve`), so the skill matches the installed version. Install any other skill with `pnpm dlx skills@latest add`.
