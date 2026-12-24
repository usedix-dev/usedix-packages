# @usedix/rut

Parse, validate and format Chilean **RUTs**. A zero-dependency core, plus one subpath per schema library (Standard Schema, Valibot, Zod, Joi), so you only load the integration you import.

[Leer en español](./README.es.md)

- **Strict**: it accepts only well-formed RUTs and always checks the Verifier digit.
- **Typed**: `CanonicalRut` is a branded type, and every failure carries a machine-readable issue code.
- **Private**: errors and issues never contain the submitted value.
- **Small**: the core is side-effect free and stays under 1.1 kB minified and gzipped.

## Install

```sh
# npm
npm install @usedix/rut

# yarn
yarn add @usedix/rut

# pnpm
pnpm add @usedix/rut
```

The package is ESM only and needs Node.js 20 or later (or any modern bundler). The schema libraries are optional peer dependencies: install only the ones you use (`valibot` `^1`, `zod` `^4`, `joi` `^18`), for example `npm install zod`, `yarn add zod` or `pnpm add zod`.

## Quick start

```ts
import { formatRut, parseRut } from "@usedix/rut";

const result = parseRut(" 12.345.678-5 ");
if (result.success) {
  result.value.canonical; // "123456785": store and compare this form
  formatRut(result.value.canonical); // "12.345.678-5": show this form
} else {
  result.issue.code; // e.g. "invalid_verifier"
}
```

In a form or API schema, use `canonicalRutSchema` from your library's subpath: it validates and outputs the Canonical RUT.

```ts
import * as z from "zod";
import { canonicalRutSchema } from "@usedix/rut/zod";

const Signup = z.object({ rut: canonicalRutSchema() });
Signup.parse({ rut: "12.345.678-5" }); // { rut: "123456785" }
```

## Terms

- **RUT**: the Chilean national identifier, a **Body** followed by a **Verifier digit**.
- **Body**: the numeric part, 1 to 8 digits, without separators or leading zeros.
- **Verifier digit**: the trailing `0`–`9` or `K`, derived from the Body by modulo 11.
- **Canonical RUT**: Body and Verifier digit with no dots, dash or spaces, uppercase: `123456785`. The one form for storage and comparison.
- **Display RUT**: with thousands dots and a dash: `12.345.678-5`.
- **Natural person** and **Legal entity**: the two kinds of RUT holder, a human being or an organization.
- **Inferred kind**: an unofficial guess of the holder's kind from the Body (see [Experimental](#experimental-usedixrutexperimental)).

## What counts as a valid RUT

Structural validity means the input has a recognized format, a nonzero Body of 1 to 8 digits after removing leading zeros, and a matching Verifier digit. Confirming that a RUT was assigned to a holder requires an authoritative source.

`1-9` is structurally valid and its Canonical RUT is `19`. If your application requires a minimum Body, pass `minBody` to the validation functions or schema adapters. For example, `canonicalRutSchema({ minBody: 1_000_000 })` rejects `1-9`, `00000001-9` and `999.999-K`, and accepts `1.000.000-9`. The minimum is inclusive and applies after removing leading zeros. It defaults to `1` and must be an integer from `1` to `99_999_999`. An invalid setting throws a `RangeError` when calling a validation function or creating a schema. To generate test data within the same range, pass that minimum as `min` to `generateRut`.

Every function and schema in the package applies the same rules:

| Input                          | Result                                                                      |
| ------------------------------ | --------------------------------------------------------------------------- |
| `123456785`                    | valid (compact)                                                             |
| `12345678-5`                   | valid (dash only)                                                           |
| `12.345.678-5`                 | valid (dots and dash)                                                       |
| `" 12.345.678-5 "`             | valid: surrounding whitespace is trimmed                                    |
| `1000005-k`                    | valid: `k` is read as `K`                                                   |
| `01.000.013-0`                 | valid: leading zeros are dropped, Body `1000013`                            |
| `12.345.6785`, `1234.5678-5`   | `invalid_format`: dots need a dash, in groups of three                      |
| `12 345 678-5`, `12_345_678-5` | `invalid_format`                                                            |
| `0-0`, `123456789-2`           | `invalid_body`: the Body must be 1 to 8 digits and not zero                 |
| `12.345.678-4`                 | `invalid_verifier`                                                          |
| `12345678`                     | `invalid_verifier`: the last character is always read as the Verifier digit |
| `12345678` (a number), `null`  | `invalid_type`: only strings are accepted                                   |

Bodies made of one repeated digit, such as `11.111.111-1`, are mathematically valid and accepted by default. Pass `rejectRepeatedDigits: true` to reject them as a business rule, with the code `repeated_digits`. Every function, schema and `generateRut` takes this option, except `computeVerifierDigit`, which works on a Body alone.

### Issue codes

| Code               | Meaning                                                        |
| ------------------ | -------------------------------------------------------------- |
| `invalid_type`     | The value is not a string.                                     |
| `invalid_format`   | The string is not a recognized RUT shape.                      |
| `invalid_body`     | The Body is outside the allowed range, including `minBody`.    |
| `invalid_verifier` | The Verifier digit does not match the Body.                    |
| `repeated_digits`  | The Body repeats one digit (only with `rejectRepeatedDigits`). |

Map codes to your own messages; the default messages are in English and never include the submitted value.

## Core API: `@usedix/rut`

### `parseRut(input, options?)`

Returns `{ success: true, value: { body, verifier, canonical } }` for valid input or `{ success: false, issue: { code, message } }` for invalid input.

```ts
parseRut("12.345.678-5"); // { success: true, value: { body: "12345678", verifier: "5", canonical: "123456785" } }
parseRut("12345678-4"); // { success: false, issue: { code: "invalid_verifier", message: "Invalid RUT: the verifier digit does not match." } }
```

### `isValidRut(input, options?)`

Returns `true` if `input` is structurally valid and satisfies the supplied options.

### `toCanonicalRut(input, options?)`

Returns the Canonical RUT, typed `CanonicalRut`. Throws `RutError` on invalid input.

```ts
toCanonicalRut("01.000.013-0"); // "10000130"
```

### `formatRut(input, options?)`

Returns the Display RUT. The Body has thousands dots by default; with `dots: false` it has none. Throws `RutError` on invalid input.

```ts
formatRut("123456785"); // "12.345.678-5"
formatRut("123456785", { dots: false }); // "12345678-5"
```

### `computeVerifierDigit(body)`

Returns the Verifier digit of a Body given as a string of digits. Throws `RutError` with `invalid_type` or `invalid_body` otherwise.

```ts
computeVerifierDigit("1000005"); // "K"
```

### `RutError`

Thrown by `toCanonicalRut`, `formatRut` and `computeVerifierDigit` (and by the experimental `inferRutKind`). It has `name: "RutError"`, the issue `code` and the default message, never the submitted value.

```ts
try {
  toCanonicalRut(input);
} catch (error) {
  if (error instanceof RutError) error.code; // e.g. "invalid_format"
}
```

### Types

`CanonicalRut`, `VerifierDigit`, `ParsedRut`, `ParseRutResult` (`ParseRutSuccess | ParseRutFailure`), `RutIssue`, `RutIssueCode`, `RutOptions` and `FormatRutOptions`.

## Schema adapters

Each subpath exports two schemas that delegate to the core:

- `rutSchema(options?)` validates and outputs the value exactly as given.
- `canonicalRutSchema(options?)` validates and outputs the Canonical RUT, typed `CanonicalRut`. Use it for anything you store.

Both take `rejectRepeatedDigits` and a `message` to replace the default text. Every issue exposes the core issue code.

### `@usedix/rut/standard-schema`

A [Standard Schema](https://standardschema.dev) v1 for any consumer that supports it (form libraries, routers, tRPC). It needs no schema library.

```ts
import { canonicalRutSchema } from "@usedix/rut/standard-schema";

const schema = canonicalRutSchema({ message: "RUT inválido" });
schema["~standard"].validate("12.345.678-5"); // { value: "123456785" }
schema["~standard"].validate("1"); // { issues: [{ code: "invalid_format", message: "RUT inválido" }] }
```

`message` is a string. Exported types: `RutStandardSchema`, `RutStandardResult`, `RutStandardIssue` and `RutSchemaOptions`.

### `@usedix/rut/valibot`

Valibot schemas for `v.object`, `v.pipe` and every Valibot method. They use only Valibot's types, so this subpath never loads `valibot` at runtime.

```ts
import * as v from "valibot";
import { canonicalRutSchema } from "@usedix/rut/valibot";

const Signup = v.object({ rut: canonicalRutSchema() });
v.parse(Signup, { rut: "12.345.678-5" }); // { rut: "123456785" }

const result = v.safeParse(Signup, { rut: "12345678-4" });
result.issues?.[0].code; // "invalid_verifier"
```

`message` is a string or a function of the issue, like any Valibot message; it falls back to the parse config's `message`, then to the core message. Exported types: `RutValibotSchema`, `RutValibotIssue` and `RutValibotOptions`.

### `@usedix/rut/zod`

Zod 4 schemas for `z.object`, `.optional()`, `.refine()` and the rest of Zod. This subpath imports `zod`.

```ts
import * as z from "zod";
import { canonicalRutSchema, isRutZodIssue } from "@usedix/rut/zod";

const Signup = z.object({ rut: canonicalRutSchema({ message: ({ code }) => t(`rut.${code}`) }) });

const result = Signup.safeParse({ rut: "12345678-4" });
const issue = result.error?.issues[0];
if (issue && isRutZodIssue(issue)) issue.params.code; // "invalid_verifier", typed RutIssueCode
```

Every failure is one `custom` issue with `params: { type: "rut", code }`, where `code` is the core code; `isRutZodIssue` narrows it. `message` is a string or a function of `{ code }`, and it takes the place of Zod's error maps and locales. `z.toJSONSchema` cannot represent these schemas (a custom type with a transform): pass `unrepresentable: "any"` or an `override` there. Exported types: `RutZodSchema`, `RutZodIssue` and `RutZodOptions`.

### `@usedix/rut/joi`

Joi 18 schemas for `Joi.object` and the rest of Joi. This subpath imports `joi`.

```ts
import Joi from "joi";
import { canonicalRutSchema } from "@usedix/rut/joi";

const Signup = Joi.object({
  rut: canonicalRutSchema()
    .required()
    .messages({ "rut.invalid_verifier": "Dígito verificador incorrecto" }),
});

Signup.validate({ rut: "12.345.678-5" }); // { value: { rut: "123456785" } }
Signup.validate({ rut: "12345678-4" }).error?.details[0]; // type "rut.invalid_verifier", context.code "invalid_verifier"
```

Each error's `type` is `rut.<code>` and its `context.code` is the core code. `message` is a string that replaces every message; override one code with Joi's `.messages()`. Like any Joi schema, it is optional unless marked `.required()`. `canonicalRutSchema` outputs the Canonical RUT even with Joi's `convert: false`, but a `.default()` value is returned as given. Exported types: `RutJoiSchema` and `RutJoiOptions`.

## Test data: `@usedix/rut/generate`

### `generateRut(options?)`

Returns a random valid Canonical RUT whose Body is between `min` and `max` (default 1 to 99,999,999), drawn uniformly. For tests and seed data; it is not meant to be unpredictable.

```ts
import { generateRut } from "@usedix/rut/generate";

generateRut({ min: 1_000_000, max: 25_000_000 }); // e.g. "147258364"
generateRut({ random: seededRandom }); // reproducible, with any source of numbers in [0, 1); defaults to Math.random
generateRut({ rejectRepeatedDigits: true }); // never a Body like 11111111
```

It throws a `RangeError` if the range is not integers with `1 <= min <= max <= 99,999,999`, if the range holds no allowed Body, or if `random` returns a value outside [0, 1). Exported type: `GenerateRutOptions`.

## Experimental: `@usedix/rut/experimental`

> **Unofficial and outside semver.** No authority (SII or Registro Civil) publishes a rule that tells a natural person's RUT from a legal entity's. Everything in this subpath may change or be removed in a minor release. Never base compliance or legal decisions on it.

### `inferRutKind(input, options?)`

Guesses from the size of the Body alone: `"legal-entity"` from `LEGAL_ENTITY_BODY_THRESHOLD` (50,000,000), `"natural-person"` below it. Throws `RutError` on invalid input.

```ts
import { inferRutKind } from "@usedix/rut/experimental";

inferRutKind("12.345.678-5"); // "natural-person"
inferRutKind("76.086.428-5"); // "legal-entity"
```

### `LEGAL_ENTITY_BODY_THRESHOLD`

The Body from which `inferRutKind` guesses a legal entity: `50_000_000`. Exported type: `InferredRutKind`.

## Privacy

Errors and issues never contain the submitted value, so a RUT doesn't leak into logs or error trackers through this package. Two schema libraries add the value on their own; log the issue's message, code and path instead:

- **Valibot** puts the object and the field value in the path items of issues inside `v.object`. Log `v.getDotPath(issue)`, not `issue.path`.
- **Joi** keeps the whole validated input on the error (`_original`, also on what `validateAsync` rejects with) and prints it in `error.annotate()`. Log `error.details`, not the error.

## Bundle size

Each subpath has a budget, minified and gzipped, enforced in CI with [size-limit](https://github.com/ai/size-limit). The Zod and Joi budgets cover the adapter only, since you already ship the library.

| Subpath                       | Budget  |
| ----------------------------- | ------- |
| `@usedix/rut`                 | 1.1 kB  |
| `@usedix/rut/standard-schema` | 1.05 kB |
| `@usedix/rut/valibot`         | 1.25 kB |
| `@usedix/rut/zod`             | 1.25 kB |
| `@usedix/rut/joi`             | 1.25 kB |
| `@usedix/rut/generate`        | 1 kB    |
| `@usedix/rut/experimental`    | 1 kB    |

Importing `@usedix/rut` never loads Valibot, Zod, Joi, the generator or the experimental helpers.

## Agent skill

The package ships an [Agent Skill](https://agentskills.io) at `node_modules/@usedix/rut/skills/usedix-rut`. It steers coding agents to `parseRut` and `canonicalRutSchema` instead of hand-written regexes.

The [`skills` CLI](https://github.com/vercel-labs/skills) links it from `node_modules` into your agents' skills folders, so it stays in step with the installed version. Run `sync` again after you upgrade `@usedix/rut`:

```sh
npm install -D skills && npx skills sync      # npm
pnpm add -D skills && pnpm exec skills sync   # pnpm
yarn add -D skills && yarn skills sync        # Yarn
```

To install it from GitHub instead, without the package (it tracks `main`, not your installed version):

```sh
npx skills add usedix-dev/usedix-packages --skill usedix-rut
```

Or link it by hand. The paths assume a `node_modules` folder at the project root (npm, pnpm, or Yarn with `nodeLinker: node-modules`):

```sh
# Claude Code
mkdir -p .claude/skills && ln -s ../../node_modules/@usedix/rut/skills/usedix-rut .claude/skills/usedix-rut

# Agents that read skills from .agents/skills
mkdir -p .agents/skills && ln -s ../../node_modules/@usedix/rut/skills/usedix-rut .agents/skills/usedix-rut
```

If your agent has no skills folder, add a line to your `AGENTS.md` or `CLAUDE.md` instead:

```md
When code validates, stores or formats a Chilean RUT, or adds a RUT field to a schema, read node_modules/@usedix/rut/skills/usedix-rut/SKILL.md first.
```

## License

MIT
