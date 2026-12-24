# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`GLOSSARY-MAP.md`** at the repo root: it points at one `GLOSSARY.md` per package. Read each one relevant to the topic.
- **`docs/adr/`**: read ADRs that touch the area you're about to work in. ADRs for every package live here.

If a package has no glossary yet, or `docs/adr/` doesn't exist, **proceed silently**. Don't flag the absence; don't suggest creating it upfront. The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates it lazily when terms or decisions actually get resolved, and adds it to `GLOSSARY-MAP.md`.

## File structure

Multi-context repo, one context per package:

```
/
├── GLOSSARY-MAP.md
├── docs/adr/
└── packages/
    └── <package>/
        └── GLOSSARY.md
```

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in the package's `GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in that glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0007 (event-sourced orders), but worth reopening because…_
