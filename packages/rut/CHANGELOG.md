# @usedix/rut

## 1.1.1

### Patch Changes

- [#44](https://github.com/usedix-dev/usedix-packages/pull/44) [`3b9b485`](https://github.com/usedix-dev/usedix-packages/commit/3b9b485bd2a6ed5585a18375b43f4de58c9c3a47) Thanks [@nikosantis](https://github.com/nikosantis)! - Fix `isRutZodIssue` matching issues of other schemas that share a code name, like those of `@usedix/public-id`. The `params` of a RUT Zod issue now include `type: "rut"`.

## 1.1.0

### Minor Changes

- [#34](https://github.com/usedix-dev/usedix-packages/pull/34) [`ea7fcbd`](https://github.com/usedix-dev/usedix-packages/commit/ea7fcbddf5a43649a48df14d82886ca0160167e9) Thanks [@nikosantis](https://github.com/nikosantis)! - Add an optional `minBody` rule to RUT validation and schema adapters. Values below the configured minimum fail with `invalid_body`.

## 1.0.1

### Patch Changes

- [#28](https://github.com/usedix-dev/usedix-packages/pull/28) [`5a1c602`](https://github.com/usedix-dev/usedix-packages/commit/5a1c602b37b74c899f3718f41d101032c044ef8d) Thanks [@nikosantis](https://github.com/nikosantis)! - Document installing the agent skill with the `skills` CLI: `skills sync` links it from `node_modules`, and `skills add usedix-dev/usedix-packages --skill usedix-rut` installs it from GitHub.

## 1.0.0

### Major Changes

- [#26](https://github.com/usedix-dev/usedix-packages/pull/26) [`c8842dd`](https://github.com/usedix-dev/usedix-packages/commit/c8842ddea55d94175527ce4bcbbfed42a3200448) Thanks [@nikosantis](https://github.com/nikosantis)! - First stable release. Parse, validate and format Chilean RUTs with a zero-dependency core (`parseRut`, `isValidRut`, `toCanonicalRut`, `formatRut`, `computeVerifierDigit`, `RutError`), schema adapters for Standard Schema, Valibot, Zod and Joi, a test-data generator (`@usedix/rut/generate`), and an agent skill shipped in the package. `@usedix/rut/experimental` (`inferRutKind`) stays outside semver.
