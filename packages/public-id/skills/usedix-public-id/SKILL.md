---
name: usedix-public-id
description: Prefixed public IDs (usr_2Vh8kQm4TzXa) with @usedix/public-id. Use when code generates, validates or types a public ID, adds a resource type or an ID prefix, adds a public ID field to a Zod, Valibot or Standard Schema schema, or exposes a database record in a URL or API.
license: MIT
---

# @usedix/public-id

A Public ID is `<prefix>_<random part>`: the Prefix tells the Resource type, and the Random part is always 12 characters. Every one is generated and checked through the project's registry, so the format has one definition.

## One registry per project

Look for an existing `definePublicIds` call before writing one. If there is none, create it in a module every consumer can import: a shared package in a monorepo, otherwise a file such as `src/public-ids.ts`. Keep that module free of database and server-only imports, so browser code can use it too.

```ts
import { definePublicIds, type PublicId } from "@usedix/public-id";

export const publicIds = definePublicIds({ user: "usr", workspace: "wsp" });

export type UserId = PublicId<typeof publicIds, "user">; // `usr_${string}`
```

To support a new Resource type, add it to that object. Its Prefix is 1 to 8 lowercase ASCII letters or digits, starts with a letter, and is not used by another type. Never build an ID by concatenation or check one with a hand-written regex.

Keep a Prefix stable once IDs that use it exist: changing it makes every stored ID and shared link invalid. Renaming the Resource type (the key) is safe for the IDs.

## Pick the entry point

| The code needs to…                       | Use                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------- |
| create an ID for a new record            | `publicIds.generate("user")`                                              |
| validate a field in a schema             | `publicIdSchema(publicIds, "user")` from the library's subpath            |
| answer yes or no, and narrow the type    | `publicIds.is(value, "user")`                                             |
| branch on the reason a value is rejected | `publicIds.parse(value, "user")`: `success`, then `value` or `issue.code` |
| find out which Resource type an ID is of | `publicIds.parse(value)`: on success, `value` is `{ id, type }`           |
| list the Resource types or Prefixes      | `publicIds.types`, `publicIds.prefixes`                                   |

Leave the Resource type out only when any registered one is acceptable. Schema subpaths:

- `@usedix/public-id/zod`: `z.object({ id: publicIdSchema(publicIds, "user") })`; read codes with `isPublicIdZodIssue(issue)` and `issue.params.code`.
- `@usedix/public-id/valibot`: `v.object({ id: publicIdSchema(publicIds, "user") })`; codes on `issue.code`.
- `@usedix/public-id/standard-schema`: for any Standard Schema consumer; codes on `issues[].code`.

Issue codes: `invalid_type` (not a string), `invalid_format` (not shaped like a Public ID), `unexpected_prefix` (well formed, but the Prefix is not registered or belongs to another Resource type). Input is never trimmed or changed. An unregistered Resource type is a bug in the code, so it throws a `RangeError`.

The types check only the Prefix: `usr_x` is assignable to `UserId`. Validate untrusted strings at runtime.

## In the database

- Keep the internal primary key, such as a UUIDv7, private: expose only the Public ID in URLs, APIs and logs.
- Store the Public ID in its own column with a unique constraint. Collisions are very unlikely, not impossible: on a violation, generate another ID and retry.
- IDs are case-sensitive: give the column a case-sensitive collation (MySQL and SQL Server often default to a case-insensitive one).

## Security

A Public ID is an identifier, never authorization or a secret. Check that the caller may access the record on every request, however hard the ID is to guess. For session tokens, API keys, invitation or password reset links, use a dedicated secret instead.

Issues never contain the submitted value. With Valibot, log `v.getDotPath(issue)` rather than `issue.path`, which holds it.

For exact signatures, every option and each library's issue shape, read the package README at `../../README.md` from this file.
