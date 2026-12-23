import Joi from "joi";

import { pickCanonical, pickInput, validateRut } from "./adapter.js";
import { assertMinBody } from "./body.js";
import type { CanonicalRut, RutIssueCode, RutOptions } from "./index.js";

/**
 * A Joi schema for RUTs. Use it alone or inside `Joi.object`; like any Joi schema it is
 * optional unless marked `.required()`.
 *
 * Each error's `type` is `rut.<code>` and its `context.code` is the core issue code.
 * Override one message with `.messages({ "rut.invalid_verifier": "…" })`.
 *
 * Error `details` never hold the submitted value. Joi itself still keeps the whole
 * validated input on the error (`_original`, also on what `validateAsync` rejects with)
 * and prints it in `error.annotate()`: log `details`, never the error or its annotation.
 */
export type RutJoiSchema<Output extends string> = Joi.AnySchema<Output>;

/** The core options plus a message for every error. */
export interface RutJoiOptions extends RutOptions {
  /** Replaces the message of every error, for example to match your product's language. */
  readonly message?: string | undefined;
}

// Joi's own phrasing: each message starts with the label, as in `"rut" must be a RUT`.
const MESSAGES = {
  "rut.invalid_type": "{{#label}} must be a string",
  "rut.invalid_format": "{{#label}} must be a RUT",
  "rut.invalid_body": "{{#label}} has a body out of range",
  "rut.invalid_verifier": "{{#label}} has a verifier digit that does not match",
  "rut.repeated_digits": "{{#label}} must not repeat a single digit",
} as const satisfies Record<`rut.${RutIssueCode}`, string>;

// Stored on the schema as one flag, so cloning (`.required()`, `.messages()`…) keeps it.
interface RutFlag extends RutOptions {
  readonly output: "input" | "canonical";
}

interface RutJoiRoot extends Joi.Root {
  rut(flag: RutFlag): RutJoiSchema<string>;
}

const rutJoi = Joi.extend((joi: Joi.Root) => ({
  type: "rut",
  base: joi.any(),
  messages: MESSAGES,
  args(schema: Joi.Schema, flag: RutFlag) {
    // Joi's types say `void`, but `$_setFlag` returns the cloned schema.
    return schema.$_setFlag("rut", flag) as unknown as Joi.Schema;
  },
  validate(value: unknown, helpers: Joi.CustomHelpers) {
    const flag = helpers.schema.$_getFlag("rut") as RutFlag;
    const result = validateRut(
      value,
      flag,
      flag.output === "canonical" ? pickCanonical : pickInput,
    );
    if (!result.success) {
      const { code } = result.issue;
      // An own `value` keeps Joi from copying the submitted value into the error context.
      return { value, errors: helpers.error(`rut.${code}`, { code, value: undefined }) };
    }
    // Converts even with Joi's `convert: false`, so the canonical schema always outputs one.
    return { value: result.value };
  },
})) as RutJoiRoot;

function createSchema<Output extends string>(
  output: RutFlag["output"],
  options: RutJoiOptions,
): RutJoiSchema<Output> {
  assertMinBody(options.minBody);
  const schema = rutJoi.rut({
    output,
    minBody: options.minBody,
    rejectRepeatedDigits: options.rejectRepeatedDigits === true,
  });
  const { message } = options;
  const typed = schema as RutJoiSchema<Output>; // the flag decides the output at runtime
  if (message === undefined) return typed;
  return typed.messages(Object.fromEntries(Object.keys(MESSAGES).map((type) => [type, message])));
}

/**
 * A Joi schema that validates a RUT and leaves the value unchanged.
 * Accepts the same shapes as `parseRut`.
 */
export function rutSchema(options: RutJoiOptions = {}): RutJoiSchema<string> {
  return createSchema("input", options);
}

/**
 * A Joi schema that validates a RUT and converts it to its Canonical RUT (`123456785`),
 * ready to store, even with Joi's `convert: false`. A `.default()` value is returned as
 * given, since Joi does not validate defaults: give it in canonical form.
 */
export function canonicalRutSchema(options: RutJoiOptions = {}): RutJoiSchema<CanonicalRut> {
  return createSchema("canonical", options);
}
