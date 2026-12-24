import * as z from "zod";

import { setUpSchema, type AnyPublicId } from "./adapter.js";
import type {
  PublicId,
  PublicIdIssueCode,
  PublicIdPrefixes,
  PublicIds,
  ResourceType,
} from "./index.js";

/**
 * A Zod schema for Public IDs. Use it alone, in `z.object`, or followed by `.refine()`.
 *
 * Every failure is one `custom` issue whose `params.code` is the core issue code: read it
 * typed with {@link isPublicIdZodIssue}. The issue never holds the submitted value, even
 * when parsing with `reportInput: true`.
 *
 * Zod's JSON Schema conversion (`z.toJSONSchema`) cannot represent this schema, because it
 * is a custom type: pass `unrepresentable: "any"` or an `override` there.
 */
export type PublicIdZodSchema<Output extends string> = z.ZodCustom<Output, string>;

export interface PublicIdZodOptions {
  /**
   * Replaces the message of every issue: a string, or a function that can pick a text by
   * the core issue `code`. Defaults to the core message. Every issue has a message, so
   * Zod's error maps (the parse `error` option, `z.config`, locales) are not consulted.
   */
  readonly message?: string | ((issue: { readonly code: PublicIdIssueCode }) => string) | undefined;
}

/** A Zod issue raised by a Public ID schema, with the core issue code in `params.code`. */
export interface PublicIdZodIssue extends z.core.$ZodIssueCustom {
  readonly params: { readonly type: "public_id"; readonly code: PublicIdIssueCode };
}

/** Whether a Zod issue comes from a Public ID schema; narrows `params.code` to the core code. */
export function isPublicIdZodIssue(issue: z.core.$ZodIssue): issue is PublicIdZodIssue {
  // The marker matters: other schemas, like those of `@usedix/rut`, share code names.
  return issue.code === "custom" && issue.params?.["type"] === "public_id";
}

/**
 * A Zod schema for the Public IDs of one Resource type. Throws a `RangeError` if `type` is
 * not registered.
 */
export function publicIdSchema<
  const Prefixes extends PublicIdPrefixes,
  Type extends ResourceType<PublicIds<Prefixes>>,
>(
  publicIds: PublicIds<Prefixes>,
  type: Type,
  options?: PublicIdZodOptions,
): PublicIdZodSchema<PublicId<PublicIds<Prefixes>, Type>>;
/** A Zod schema for the Public IDs of any registered Resource type. */
export function publicIdSchema<const Prefixes extends PublicIdPrefixes>(
  publicIds: PublicIds<Prefixes>,
  options?: PublicIdZodOptions,
): PublicIdZodSchema<PublicId<PublicIds<Prefixes>>>;
export function publicIdSchema(
  publicIds: PublicIds<PublicIdPrefixes>,
  ...args: (string | PublicIdZodOptions | undefined)[]
): PublicIdZodSchema<AnyPublicId> {
  const { parse, options } = setUpSchema(publicIds, args);
  // A check, not a transform: the value never changes, so `z.encode` works too.
  return z.custom<AnyPublicId>().check((payload) => {
    const result = parse(payload.value);
    if (result.success) return;
    const { code, message } = result.issue;
    // Without `continue`, the issue aborts: a following `.refine()` never sees a bad value.
    payload.issues.push({
      code: "custom",
      input: undefined,
      params: { type: "public_id", code },
      message:
        typeof options.message === "function"
          ? options.message({ code })
          : (options.message ?? message),
    });
  });
}
