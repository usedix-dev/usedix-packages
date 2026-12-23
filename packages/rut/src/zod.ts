import * as z from "zod";

import { pickCanonical, pickInput, validateRut, type PickOutput } from "./adapter.js";
import { assertMinBody } from "./body.js";
import type { CanonicalRut, RutIssueCode, RutOptions } from "./index.js";

/**
 * A Zod schema for RUTs. Use it alone, in `z.object`, or followed by `.refine()`.
 *
 * Every failure is one `custom` issue whose `params.code` is the core issue code: read it
 * typed with {@link isRutZodIssue}. The issue never holds the submitted value, even when
 * parsing with `reportInput: true`.
 *
 * Zod's JSON Schema conversion (`z.toJSONSchema`) cannot represent this schema, because it
 * is a custom type with a transform: pass `unrepresentable: "any"` or an `override` there.
 */
export type RutZodSchema<Output extends string> = z.ZodPipe<
  z.ZodCustom<string, string>,
  z.ZodTransform<Output, string>
>;

export interface RutZodOptions extends RutOptions {
  /**
   * Replaces the message of every issue: a string, or a function that can pick a text by
   * the core issue `code`. Defaults to the core message. Every issue has a message, so
   * Zod's error maps (the parse `error` option, `z.config`, locales) are not consulted.
   */
  readonly message?: string | ((issue: { readonly code: RutIssueCode }) => string) | undefined;
}

/** A Zod issue raised by a RUT schema, with the core issue code in `params.code`. */
export interface RutZodIssue extends z.core.$ZodIssueCustom {
  readonly params: { readonly code: RutIssueCode };
}

// Every core issue code; `satisfies` fails the build if the core adds one.
const RUT_ISSUE_CODES = {
  invalid_type: true,
  invalid_format: true,
  invalid_body: true,
  invalid_verifier: true,
  repeated_digits: true,
} as const satisfies Record<RutIssueCode, true>;

/** Whether a Zod issue comes from a RUT schema; narrows `params.code` to the core code. */
export function isRutZodIssue(issue: z.core.$ZodIssue): issue is RutZodIssue {
  const code: unknown = issue.code === "custom" ? issue.params?.["code"] : undefined;
  return typeof code === "string" && Object.hasOwn(RUT_ISSUE_CODES, code);
}

function createSchema<Output extends string>(
  options: RutZodOptions,
  toOutput: PickOutput<Output>,
): RutZodSchema<Output> {
  assertMinBody(options.minBody);
  // z.custom without a check accepts any value: the core reports non-strings as invalid_type.
  return z.custom<string>().transform((value, ctx) => {
    const result = validateRut(value, options, toOutput);
    if (result.success) return result.value;
    const { code, message } = result.issue;
    ctx.issues.push({
      code: "custom",
      input: undefined,
      params: { code },
      message:
        typeof options.message === "function"
          ? options.message({ code })
          : (options.message ?? message),
    });
    return z.NEVER;
  });
}

/**
 * A Zod schema that validates a RUT and outputs it exactly as given.
 * Accepts the same shapes as `parseRut`.
 */
export function rutSchema(options: RutZodOptions = {}): RutZodSchema<string> {
  return createSchema(options, pickInput);
}

/**
 * A Zod schema that validates a RUT and outputs its Canonical RUT (`123456785`), ready to
 * store.
 */
export function canonicalRutSchema(options: RutZodOptions = {}): RutZodSchema<CanonicalRut> {
  return createSchema(options, pickCanonical);
}
