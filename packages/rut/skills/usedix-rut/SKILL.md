---
name: usedix-rut
description: Chilean RUT handling with @usedix/rut. Use when code validates, stores or formats a Chilean RUT, adds a RUT field to a Zod, Valibot, Joi or Standard Schema schema, or needs RUTs as test data.
license: MIT
---

# @usedix/rut

Every RUT task goes through `@usedix/rut`: its core already handles the accepted shapes, the modulo 11 Verifier digit and the issue codes. Import these functions wherever a RUT is checked, in place of a regex or a hand-written modulo 11, so every check follows the same rules.

## Pick the entry point

| The code needs to…                 | Use                                                                     |
| ---------------------------------- | ----------------------------------------------------------------------- |
| validate a field in a schema       | `canonicalRutSchema()` from the library's subpath                       |
| validate and branch on the reason  | `parseRut(input)`: `success`, then `value` or `issue.code`              |
| get the form to store or compare   | `toCanonicalRut(input)`, typed `CanonicalRut` (`123456785`)             |
| show a RUT to people               | `formatRut(input)` (`12.345.678-5`), `{ dots: false }` for `12345678-5` |
| answer yes or no                   | `isValidRut(input)`                                                     |
| make valid RUTs for tests or seeds | `generateRut({ min, max })` from `@usedix/rut/generate`                 |

Schema subpaths, each with `rutSchema` (keeps the input) and `canonicalRutSchema` (outputs the Canonical RUT):

- `@usedix/rut/zod`: `z.object({ rut: canonicalRutSchema() })`; read codes with `isRutZodIssue(issue)` and `issue.params.code`.
- `@usedix/rut/valibot`: `v.object({ rut: canonicalRutSchema() })`; codes on `issue.code`.
- `@usedix/rut/joi`: `Joi.object({ rut: canonicalRutSchema().required() })`; codes on `details[].context.code`, types `rut.<code>`.
- `@usedix/rut/standard-schema`: for any Standard Schema consumer; codes on `issues[].code`.

Use `canonicalRutSchema` for any value that is stored, so the database holds one form per RUT.

## Rules the package applies

- Accepted shapes: `123456785`, `12345678-5`, `12.345.678-5`, with surrounding spaces, a lowercase `k` and leading zeros. Dotted input needs correct thousands groups and the dash.
- The Body is 1 to 8 digits and not zero; the last character is always the Verifier digit.
- Only strings are RUTs: numbers fail with `invalid_type`. Keep RUTs as strings end to end.
- Issue codes: `invalid_type`, `invalid_format`, `invalid_body`, `invalid_verifier`, `repeated_digits`. Translate by code: pass `message` (a string; in Zod also a function of `{ code }`, in Valibot a function of the issue) or map `issue.code` in the UI.
- Set `minBody` on a validator or schema when the application has a minimum Body. For matching test data, pass the same value as `min` to `generateRut`.
- `rejectRepeatedDigits: true` rejects Bodies like `11111111`, a business rule; they are valid by default.

## Privacy

Errors never contain the submitted value. Log the code, message and path the package gives. With Valibot, log `v.getDotPath(issue)` rather than `issue.path`; with Joi, log `error.details` rather than the error, which keeps the original input.

## Experimental

`inferRutKind` in `@usedix/rut/experimental` guesses Natural person vs Legal entity from an unofficial Body threshold, outside semver. Use it only for hints the user can correct, and only when the user asks for it.

For exact signatures, every option and each library's issue shape, read the package README at `../../README.md` from this file.
