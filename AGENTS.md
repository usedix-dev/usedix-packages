# usedix-packages

Monorepo of public, open-source TypeScript packages published to npm under the `@usedix` scope. Everything in the repo (code, comments, docs, commits) is in English; package READMEs may also ship a Spanish version.

## Git policy

Agents never run `git commit` or `git push`. The maintainer publishes all changes. Prepare changes locally and suggest a commit message instead.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues on `usedix-dev/usedix-packages`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root, created lazily. See `docs/agents/domain.md`.
