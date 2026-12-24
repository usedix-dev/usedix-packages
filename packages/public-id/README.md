# @usedix/public-id

Generate, validate and type prefixed **public IDs** such as `usr_2Vh8kQm4TzXa`. A zero-dependency core, plus one subpath per schema library (Standard Schema, Valibot, Zod), so you only load the integration you import.

[Leer en español](./README.es.md)

- **Yours**: you declare the prefixes; the package ships none.
- **Typed**: each ID is a template literal type (`usr_${string}`), and every failure carries a machine-readable issue code.
- **Unbiased**: about 70 random bits per ID from `crypto.getRandomValues`, with every character equally likely.
- **Small**: the core is side-effect free and stays under 1.1 kB minified and gzipped.

Use it when your primary keys shouldn't leave the database: a UUIDv7, for example, contains its creation time, and a serial number tells how many records you have.

## Install

```sh
# npm
npm install @usedix/public-id

# yarn
yarn add @usedix/public-id

# pnpm
pnpm add @usedix/public-id
```

The package is ESM only and needs Node.js 20 or later, or any modern browser or bundler. The schema libraries are optional peer dependencies: install only the ones you use (`valibot` `^1`, `zod` `^4`), for example `npm install zod`, `yarn add zod` or `pnpm add zod`.

## Quick start

Declare your registry once:

```ts
// public-ids.ts
import { definePublicIds, type PublicId } from "@usedix/public-id";

export const publicIds = definePublicIds({ user: "usr", workspace: "wsp" });

export type UserId = PublicId<typeof publicIds, "user">; // `usr_${string}`
export type AnyId = PublicId<typeof publicIds>; // `usr_${string}` | `wsp_${string}`
```

Then use it everywhere:

```ts
import { publicIds } from "./public-ids.js";

publicIds.generate("user"); // e.g. "usr_2Vh8kQm4TzXa"

const result = publicIds.parse(input, "user");
if (result.success) {
  result.value.id; // typed `usr_${string}`
} else {
  result.issue.code; // e.g. "unexpected_prefix"
}
```

In a form or API schema, use `publicIdSchema` from your library's subpath:

```ts
import * as z from "zod";
import { publicIdSchema } from "@usedix/public-id/zod";

import { publicIds } from "./public-ids.js";

const Params = z.object({ userId: publicIdSchema(publicIds, "user") });
Params.parse({ userId: "usr_2Vh8kQm4TzXa" }); // { userId: "usr_2Vh8kQm4TzXa" }
```

### Where to put the registry

Keep one registry per project, in a module that every consumer can import: a file such as `src/public-ids.ts`, or a shared package in a monorepo. Don't import your database client or other server-only code there, so the browser can validate IDs with the same module.

## Terms

- **Public ID**: an identifier meant to be seen outside the application, in place of the internal primary key: a **Prefix**, an underscore and a **Random part**.
- **Resource type**: a kind of thing that has Public IDs, named as your code names it: `user`, `workspace`.
- **Prefix**: the part that tells the Resource type: `usr`.
- **Random part**: the 12 random characters after the underscore: `2Vh8kQm4TzXa`.

## Format

- A Prefix has 1 to 8 lowercase ASCII letters or digits and starts with a letter. Each one belongs to a single Resource type.
- The Random part always has 12 characters from `123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz`: digits and letters without `0`, `I`, `O` and `l`, which are easy to confuse.
- IDs are **case-sensitive**, and validation never trims or changes the input.

With `{ user: "usr", workspace: "wsp" }`, asking for a `user`:

| Input                          | Result                                                    |
| ------------------------------ | --------------------------------------------------------- |
| `usr_2Vh8kQm4TzXa`             | valid                                                     |
| `wsp_2Vh8kQm4TzXa`             | `unexpected_prefix`: valid only when any type is accepted |
| `ord_2Vh8kQm4TzXa`             | `unexpected_prefix`: the Prefix is not registered         |
| `usr_2Vh8`, `USR_2Vh8kQm4TzXa` | `invalid_format`                                          |
| `" usr_2Vh8kQm4TzXa"`          | `invalid_format`: whitespace is not trimmed               |
| `42`, `null`                   | `invalid_type`: only strings are accepted                 |

### Issue codes

| Code                | Meaning                                                                            |
| ------------------- | ---------------------------------------------------------------------------------- |
| `invalid_type`      | The value is not a string.                                                         |
| `invalid_format`    | The string is not shaped like a Public ID.                                         |
| `unexpected_prefix` | Well formed, but the Prefix is not registered or belongs to another Resource type. |

Map codes to your own messages; the default messages are in English. Issues never contain the submitted value.

## What a Public ID does not protect

A Public ID hides your internal key. It is **not authorization and not a secret**:

- **Check access on every request.** IDs are hard to guess, but they end up in URLs, logs, screenshots and shared links. Whoever holds one must still be allowed to see the record.
- **Don't use one as a credential.** Session tokens, API keys, and invitation or password reset links need a dedicated secret.
- **The Prefix is public.** Anyone who sees an ID learns its Resource type.

### Storing them

- Put a **unique constraint** on the column. Collisions are very unlikely (about one chance in a million after 54 million IDs of one Resource type), not impossible: on a violation, generate another ID and retry.
- Use a **case-sensitive collation**. MySQL and SQL Server often default to a case-insensitive one, which would treat different IDs as equal.
- **Keep a Prefix stable** once IDs that use it exist: changing it invalidates every stored ID and shared link.

## Core API: `@usedix/public-id`

### `definePublicIds(prefixes)`

Creates the registry from the Prefix of each Resource type. Throws a `RangeError` that lists every invalid or duplicate Prefix. The registry's functions can be detached: `const { generate } = publicIds`.

```ts
definePublicIds({ user: "USR", order: "ord", organization: "ord" });
// RangeError: definePublicIds: invalid prefixes.
// - "user": a prefix must be 1 to 8 lowercase letters or digits, starting with a letter
// - "order", "organization": share the prefix "ord"
```

`generate`, `is` and `parse` throw a `RangeError` when given a Resource type that is not registered: that is a bug in the code, not invalid input.

### `publicIds.generate(type)`

Returns a new Public ID of that Resource type, from the platform's `crypto.getRandomValues`.

### `publicIds.is(value, type?)`

A type guard: whether `value` is a Public ID of `type`, or of any registered Resource type without it. Inside an array method, wrap it, because `filter` also passes the index: `values.filter((value) => publicIds.is(value))`.

### `publicIds.parse(value, type?)`

Never throws on invalid input. Returns `{ success: true, value: { id, type } }` or `{ success: false, issue: { code, message } }`. Without `type` it accepts any registered Resource type and tells you which one it found:

```ts
const result = publicIds.parse("wsp_2Vh8kQm4TzXa");
if (result.success && result.value.type === "workspace") {
  result.value.id; // narrowed to `wsp_${string}`
}
```

### `publicIds.types` and `publicIds.prefixes`

The registered Resource types, `["user", "workspace"]`, and the Prefix of each, `{ user: "usr", workspace: "wsp" }`. Both are frozen.

### Types

- `PublicId<typeof publicIds, "user">` is `` `usr_${string}` ``; without the second argument, the union of every Resource type. It is a template literal, not a brand, so IDs fit columns and fixtures typed the same way. It checks the Prefix only (`usr_x` is assignable): validate untrusted strings at runtime.
- `ResourceType<typeof publicIds>` is `"user" | "workspace"`.
- Also exported: `PublicIds`, `PublicIdPrefixes`, `PublicIdRegistry`, `ParsedPublicId`, `ParsePublicIdResult` (`ParsePublicIdSuccess | ParsePublicIdFailure`), `PublicIdIssue` and `PublicIdIssueCode`.

## Schema adapters

Each subpath exports `publicIdSchema`, which delegates to your registry and leaves the value unchanged:

```ts
publicIdSchema(publicIds, "user"); // one Resource type
publicIdSchema(publicIds); // any registered Resource type
publicIdSchema(publicIds, "user", { message: "Invalid user ID" });
publicIdSchema(publicIds, { message: "Invalid ID" });
```

`message` replaces the default text, and every issue exposes the core issue code. An unregistered Resource type throws a `RangeError` when the schema is created.

### `@usedix/public-id/standard-schema`

A [Standard Schema](https://standardschema.dev) v1 for any consumer that supports it (form libraries, routers, tRPC). It needs no schema library.

```ts
import { publicIdSchema } from "@usedix/public-id/standard-schema";

const schema = publicIdSchema(publicIds, "user");
schema["~standard"].validate("usr_2Vh8kQm4TzXa"); // { value: "usr_2Vh8kQm4TzXa" }
schema["~standard"].validate("wsp_2Vh8kQm4TzXa"); // { issues: [{ code: "unexpected_prefix", message: "Invalid public ID: unexpected prefix." }] }
```

`message` is a string. Exported types: `PublicIdStandardSchema`, `PublicIdStandardResult`, `PublicIdStandardIssue` and `PublicIdSchemaOptions`.

### `@usedix/public-id/valibot`

Valibot schemas for `v.object`, `v.pipe` and every Valibot method. They use only Valibot's types, so this subpath never loads `valibot` at runtime.

```ts
import * as v from "valibot";
import { publicIdSchema } from "@usedix/public-id/valibot";

const Params = v.object({ userId: publicIdSchema(publicIds, "user") });
v.parse(Params, { userId: "usr_2Vh8kQm4TzXa" }); // { userId: "usr_2Vh8kQm4TzXa" }

const result = v.safeParse(Params, { userId: "wsp_2Vh8kQm4TzXa" });
result.issues?.[0].code; // "unexpected_prefix"
```

`message` is a string or a function of the issue, like any Valibot message; it falls back to the parse config's `message`, then to the core message. Valibot puts the object and the field value in the path items of issues inside `v.object`: log `v.getDotPath(issue)`, not `issue.path`. Exported types: `PublicIdValibotSchema`, `PublicIdValibotIssue` and `PublicIdValibotOptions`.

### `@usedix/public-id/zod`

Zod 4 schemas for `z.object`, `.optional()`, `.refine()` and the rest of Zod. This subpath imports `zod`.

```ts
import * as z from "zod";
import { isPublicIdZodIssue, publicIdSchema } from "@usedix/public-id/zod";

const Params = z.object({
  userId: publicIdSchema(publicIds, "user", { message: ({ code }) => t(`publicId.${code}`) }),
});

const result = Params.safeParse({ userId: "wsp_2Vh8kQm4TzXa" });
const issue = result.error?.issues[0];
if (issue && isPublicIdZodIssue(issue)) issue.params.code; // "unexpected_prefix", typed PublicIdIssueCode
```

Every failure is one `custom` issue with `params: { type: "public_id", code }`; `isPublicIdZodIssue` narrows it. `message` is a string or a function of `{ code }`, and it takes the place of Zod's error maps and locales. `z.toJSONSchema` cannot represent these schemas (a custom type): pass `unrepresentable: "any"` or an `override` there. Exported types: `PublicIdZodSchema`, `PublicIdZodIssue` and `PublicIdZodOptions`.

## Bundle size

Each subpath has a budget, minified and gzipped, enforced in CI with [size-limit](https://github.com/ai/size-limit). The adapters receive your registry, so their budgets don't include the core, and Zod's doesn't include Zod.

| Subpath                             | Budget |
| ----------------------------------- | ------ |
| `@usedix/public-id`                 | 1.1 kB |
| `@usedix/public-id/standard-schema` | 450 B  |
| `@usedix/public-id/valibot`         | 700 B  |
| `@usedix/public-id/zod`             | 550 B  |

Importing `@usedix/public-id` never loads Valibot or Zod.

## Agent skill

The package ships an [Agent Skill](https://agentskills.io) at `node_modules/@usedix/public-id/skills/usedix-public-id`. It steers coding agents to one registry per project instead of hand-built IDs and regexes.

The [`skills` CLI](https://github.com/vercel-labs/skills) links it from `node_modules` into your agents' skills folders, so it stays in step with the installed version. Run `sync` again after you upgrade `@usedix/public-id`:

```sh
npm install -D skills && npx skills sync      # npm
pnpm add -D skills && pnpm exec skills sync   # pnpm
yarn add -D skills && yarn skills sync        # Yarn
```

To install it from GitHub instead, without the package (it tracks `main`, not your installed version):

```sh
npx skills add usedix-dev/usedix-packages --skill usedix-public-id
```

Or link it by hand. The paths assume a `node_modules` folder at the project root (npm, pnpm, or Yarn with `nodeLinker: node-modules`):

```sh
# Claude Code
mkdir -p .claude/skills && ln -s ../../node_modules/@usedix/public-id/skills/usedix-public-id .claude/skills/usedix-public-id

# Agents that read skills from .agents/skills
mkdir -p .agents/skills && ln -s ../../node_modules/@usedix/public-id/skills/usedix-public-id .agents/skills/usedix-public-id
```

If your agent has no skills folder, add a line to your `AGENTS.md` or `CLAUDE.md` instead:

```md
When code generates, validates or types a public ID, or adds a resource type, read node_modules/@usedix/public-id/skills/usedix-public-id/SKILL.md first.
```

## License

MIT
