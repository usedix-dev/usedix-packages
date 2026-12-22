# @usedix/rut

## 1.0.0

### Major Changes

- [#26](https://github.com/usedix-dev/usedix-packages/pull/26) [`c8842dd`](https://github.com/usedix-dev/usedix-packages/commit/c8842ddea55d94175527ce4bcbbfed42a3200448) Thanks [@nikosantis](https://github.com/nikosantis)! - First stable release. Parse, validate and format Chilean RUTs with a zero-dependency core (`parseRut`, `isValidRut`, `toCanonicalRut`, `formatRut`, `computeVerifierDigit`, `RutError`), schema adapters for Standard Schema, Valibot, Zod and Joi, a test-data generator (`@usedix/rut/generate`), and an agent skill shipped in the package. `@usedix/rut/experimental` (`inferRutKind`) stays outside semver.
