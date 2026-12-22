import type {
  BaseIssue,
  BaseSchema,
  Config,
  ErrorMessage,
  OutputDataset,
  StandardProps,
  UnknownDataset,
} from "valibot";

import { parseRut, type CanonicalRut, type RutIssueCode, type RutOptions } from "./index.js";

// Valibot schemas are plain objects that follow its `BaseSchema` contract, so this subpath
// only needs Valibot's types: it never loads `valibot` at runtime.

/** The Valibot issue of a RUT schema. It carries the core issue `code`. */
export interface RutValibotIssue extends BaseIssue<unknown> {
  readonly kind: "schema";
  readonly type: "rut";
  readonly expected: "RUT";
  readonly code: RutIssueCode;
}

type RutValibotSchemaFactory = typeof rutSchema | typeof canonicalRutSchema;

/**
 * A Valibot schema for RUTs. Use it alone, in `v.object`, or in `v.pipe`.
 *
 * Its own issue never holds the submitted value: `input` is `undefined` and `received` is
 * the input's type. Inside `v.object`, Valibot itself adds a path item with the object and
 * the field value, so log `message`, `code` and `v.getDotPath(issue)`, never `path`.
 */
export interface RutValibotSchema<Output extends string> extends BaseSchema<
  string,
  Output,
  RutValibotIssue
> {
  readonly type: "rut";
  readonly reference: RutValibotSchemaFactory;
  readonly expects: "RUT";
  readonly message: ErrorMessage<RutValibotIssue> | undefined;
}

export interface RutValibotOptions extends RutOptions {
  /**
   * Replaces the message of every issue: a string, or a function of the issue that can
   * pick a text by its `code`. Falls back to the parse config's `message`, then to the
   * core message. Valibot's global and specific message stores are not consulted.
   */
  readonly message?: ErrorMessage<RutValibotIssue> | undefined;
}

// Describes the input without revealing it: an issue never contains the submitted value.
function describeType(value: unknown): string {
  return value === null ? "null" : typeof value;
}

function createSchema<Output extends string>(
  reference: RutValibotSchemaFactory,
  options: RutValibotOptions,
  toOutput: (input: string, canonical: CanonicalRut) => Output,
): RutValibotSchema<Output> {
  return {
    kind: "schema",
    type: "rut",
    reference,
    expects: "RUT",
    async: false,
    message: options.message,
    get "~standard"(): StandardProps<string, Output> {
      return {
        version: 1,
        vendor: "valibot",
        validate: (value) => {
          const dataset = this["~run"]({ value }, {});
          if (!dataset.typed) {
            // A RUT schema's own issues never have a path: keep the message and code.
            return { issues: dataset.issues.map(({ message, code }) => ({ message, code })) };
          }
          return { value: dataset.value };
        },
      };
    },
    "~run"(
      dataset: UnknownDataset,
      config: Config<BaseIssue<unknown>>,
    ): OutputDataset<Output, RutValibotIssue> {
      const result = parseRut(dataset.value, options);
      if (result.success) {
        // parseRut only succeeds for strings.
        return { typed: true, value: toOutput(dataset.value as string, result.value.canonical) };
      }
      const issue: RutValibotIssue = {
        kind: "schema",
        type: "rut",
        input: undefined,
        expected: "RUT",
        received: describeType(dataset.value),
        message: result.issue.message,
        code: result.issue.code,
        lang: config.lang,
        abortEarly: config.abortEarly,
        abortPipeEarly: config.abortPipeEarly,
      };
      const message = options.message ?? config.message;
      const resolved = typeof message === "function" ? message(issue) : message;
      return {
        typed: false,
        value: dataset.value,
        issues: [resolved === undefined ? issue : { ...issue, message: resolved }],
      };
    },
  };
}

/**
 * A Valibot schema that validates a RUT and outputs it exactly as given.
 * Accepts the same shapes as `parseRut`; each issue carries the core issue `code`.
 */
export function rutSchema(options: RutValibotOptions = {}): RutValibotSchema<string> {
  return createSchema(rutSchema, options, (input) => input);
}

/**
 * A Valibot schema that validates a RUT and outputs its Canonical RUT (`123456785`),
 * ready to store. Each issue carries the core issue `code`.
 */
export function canonicalRutSchema(
  options: RutValibotOptions = {},
): RutValibotSchema<CanonicalRut> {
  return createSchema(canonicalRutSchema, options, (_input, canonical) => canonical);
}
