import { pickCanonical, pickInput, validateRut, type PickOutput } from "./adapter.js";
import { assertMinBody } from "./body.js";
import type { CanonicalRut, RutIssue, RutOptions } from "./index.js";

// The Standard Schema v1 interfaces this subpath implements, copied from
// `@standard-schema/spec` (MIT) as the spec invites, so the subpath has no dependency.
// Only what a schema needs to expose is kept. Shapes follow the spec, narrowed where this
// subpath is stricter: `validate` is always synchronous and every issue has a `code`.

/** A Standard Schema v1 issue that also carries the core issue code. */
export interface RutStandardIssue extends RutIssue {
  readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }> | undefined;
}

/** The result of a {@link RutStandardSchema}'s `validate`. */
export type RutStandardResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<RutStandardIssue> };

/** A Standard Schema v1 for RUTs, usable by any Standard Schema consumer. */
export interface RutStandardSchema<Output extends string> {
  readonly "~standard": {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (
      value: unknown,
      options?: { readonly libraryOptions?: Record<string, unknown> | undefined },
    ) => RutStandardResult<Output>;
    readonly types?: { readonly input: string; readonly output: Output } | undefined;
  };
}

export interface RutSchemaOptions extends RutOptions {
  /** Replaces the message of every issue, for example to match your product's language. */
  readonly message?: string | undefined;
}

function createSchema<Output extends string>(
  options: RutSchemaOptions,
  toOutput: PickOutput<Output>,
): RutStandardSchema<Output> {
  assertMinBody(options.minBody);
  return {
    "~standard": {
      version: 1,
      vendor: "@usedix/rut",
      validate(value) {
        const result = validateRut(value, options, toOutput);
        if (!result.success) {
          const { code, message } = result.issue;
          return { issues: [{ code, message: options.message ?? message }] };
        }
        return { value: result.value };
      },
    },
  };
}

/**
 * A Standard Schema that validates a RUT and outputs it exactly as given.
 * Accepts the same shapes as `parseRut`; each issue carries the core issue `code`.
 */
export function rutSchema(options: RutSchemaOptions = {}): RutStandardSchema<string> {
  return createSchema(options, pickInput);
}

/**
 * A Standard Schema that validates a RUT and outputs its Canonical RUT (`123456785`),
 * ready to store. Each issue carries the core issue `code`.
 */
export function canonicalRutSchema(
  options: RutSchemaOptions = {},
): RutStandardSchema<CanonicalRut> {
  return createSchema(options, pickCanonical);
}
