import type {
  BaseIssue,
  BaseSchema,
  Config,
  ErrorMessage,
  OutputDataset,
  StandardProps,
  UnknownDataset,
} from "valibot";

import { setUpSchema, type AnyPublicId } from "./adapter.js";
import type {
  PublicId,
  PublicIdIssueCode,
  PublicIdPrefixes,
  PublicIds,
  ResourceType,
} from "./index.js";

// Valibot schemas are plain objects that follow its `BaseSchema` contract, so this subpath
// only needs Valibot's types: it never loads `valibot` at runtime.

/** The Valibot issue of a Public ID schema. It carries the core issue `code`. */
export interface PublicIdValibotIssue extends BaseIssue<unknown> {
  readonly kind: "schema";
  readonly type: "public_id";
  readonly expected: "Public ID";
  readonly code: PublicIdIssueCode;
}

/**
 * A Valibot schema for Public IDs. Use it alone, in `v.object`, or in `v.pipe`.
 *
 * Its own issue never holds the submitted value: `input` is `undefined` and `received` is
 * the input's type. Inside `v.object`, Valibot itself adds a path item with the object and
 * the field value, so log `message`, `code` and `v.getDotPath(issue)`, never `path`.
 */
export interface PublicIdValibotSchema<Output extends string> extends BaseSchema<
  string,
  Output,
  PublicIdValibotIssue
> {
  readonly type: "public_id";
  readonly reference: typeof publicIdSchema;
  readonly expects: "Public ID";
  readonly message: ErrorMessage<PublicIdValibotIssue> | undefined;
}

export interface PublicIdValibotOptions {
  /**
   * Replaces the message of every issue: a string, or a function of the issue that can
   * pick a text by its `code`. Falls back to the parse config's `message`, then to the
   * core message. Valibot's global and specific message stores are not consulted.
   */
  readonly message?: ErrorMessage<PublicIdValibotIssue> | undefined;
}

// Describes the input without revealing it: an issue never contains the submitted value.
function describeType(value: unknown): string {
  return value === null ? "null" : typeof value;
}

/**
 * A Valibot schema for the Public IDs of one Resource type. Each issue carries the core
 * issue `code`. Throws a `RangeError` if `type` is not registered.
 */
export function publicIdSchema<
  const Prefixes extends PublicIdPrefixes,
  Type extends ResourceType<PublicIds<Prefixes>>,
>(
  publicIds: PublicIds<Prefixes>,
  type: Type,
  options?: PublicIdValibotOptions,
): PublicIdValibotSchema<PublicId<PublicIds<Prefixes>, Type>>;
/** A Valibot schema for the Public IDs of any registered Resource type. */
export function publicIdSchema<const Prefixes extends PublicIdPrefixes>(
  publicIds: PublicIds<Prefixes>,
  options?: PublicIdValibotOptions,
): PublicIdValibotSchema<PublicId<PublicIds<Prefixes>>>;
export function publicIdSchema(
  publicIds: PublicIds<PublicIdPrefixes>,
  ...args: (string | PublicIdValibotOptions | undefined)[]
): PublicIdValibotSchema<AnyPublicId> {
  const { parse, options } = setUpSchema(publicIds, args);
  return {
    kind: "schema",
    type: "public_id",
    reference: publicIdSchema,
    expects: "Public ID",
    async: false,
    message: options.message,
    get "~standard"(): StandardProps<string, AnyPublicId> {
      return {
        version: 1,
        vendor: "valibot",
        validate: (value) => {
          const dataset = this["~run"]({ value }, {});
          if (!dataset.typed) {
            // A Public ID schema's own issues never have a path: keep the message and code.
            return { issues: dataset.issues.map(({ message, code }) => ({ message, code })) };
          }
          return { value: dataset.value };
        },
      };
    },
    "~run"(
      dataset: UnknownDataset,
      config: Config<BaseIssue<unknown>>,
    ): OutputDataset<AnyPublicId, PublicIdValibotIssue> {
      const result = parse(dataset.value);
      if (result.success) return { typed: true, value: result.value.id };
      const issue: PublicIdValibotIssue = {
        kind: "schema",
        type: "public_id",
        input: undefined,
        expected: "Public ID",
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
