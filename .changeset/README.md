# Changesets

Every PR that changes what a package ships (the files `changedFilePatterns` lists in [`config.json`](./config.json): source, skill, READMEs, `package.json` and build config) adds a changeset: run `pnpm changeset`, pick the packages and the bump, and write one line for the changelog. CI fails the PR without one. For a change that ships nothing worth a release, run `pnpm changeset --empty`.

On `main`, the release workflow turns pending changesets into a version PR that bumps versions and writes each package's `CHANGELOG.md`. Merging that PR publishes to npm through trusted publishing, with provenance, tags each release as `@usedix/<name>@<version>` and creates a GitHub Release for it. Nothing publishes while a public package is still at `0.0.0`. See [Changesets](https://github.com/changesets/changesets) for the format.
