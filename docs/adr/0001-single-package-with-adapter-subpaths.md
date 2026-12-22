# One package per domain, with validator adapters as subpath exports

Each package (starting with `@usedix/rut`) ships its zero-dependency core at the root export and one subpath per schema library (`/standard-schema`, `/valibot`, `/zod`, `/joi`). The schema libraries are optional `peerDependencies` (`peerDependenciesMeta.<lib>.optional: true`), so a consumer installs nothing extra unless they import an adapter, and bundlers only include the subpaths actually imported. We chose this over separate packages per library (`@usedix/rut-zod`, ...) because it keeps one version, one install and one changelog per domain, while still guaranteeing core-only consumers never pull in a schema library.

## Considered Options

- **Separate adapter packages**: independent versioning per adapter, but multiplies packages, releases and version skew for no bundle-size gain. Revisit only if an adapter needs a release cadence the core can't follow.
- **Schema libraries as regular dependencies**: rejected; it forces every consumer to install libraries they don't use.
