import { setUpSchema, type AnyPublicId } from "./adapter.js";
import type {
  PublicId,
  PublicIdIssue,
  PublicIdPrefixes,
  PublicIds,
  ResourceType,
} from "./index.js";

// The Standard Schema v1 interfaces this subpath implements, copied from
// `@standard-schema/spec` (MIT) as the spec invites, so the subpath has no dependency.
// Only what a schema needs to expose is kept. Shapes follow the spec, narrowed where this
// subpath is stricter: `validate` is always synchronous and every issue has a `code`.

/** A Standard Schema v1 issue that also carries the core issue code. */
export interface PublicIdStandardIssue extends PublicIdIssue {
  readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }> | undefined;
}

/** The result of a {@link PublicIdStandardSchema}'s `validate`. */
export type PublicIdStandardResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<PublicIdStandardIssue> };

/** A Standard Schema v1 for Public IDs, usable by any Standard Schema consumer. */
export interface PublicIdStandardSchema<Output extends string> {
  readonly "~standard": {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (
      value: unknown,
      options?: { readonly libraryOptions?: Record<string, unknown> | undefined },
    ) => PublicIdStandardResult<Output>;
    readonly types?: { readonly input: string; readonly output: Output } | undefined;
  };
}

export interface PublicIdSchemaOptions {
  /** Replaces the message of every issue, for example to match your product's language. */
  readonly message?: string | undefined;
}

/**
 * A Standard Schema for the Public IDs of one Resource type. Each issue carries the core
 * issue `code`. Throws a `RangeError` if `type` is not registered.
 */
export function publicIdSchema<
  const Prefixes extends PublicIdPrefixes,
  Type extends ResourceType<PublicIds<Prefixes>>,
>(
  publicIds: PublicIds<Prefixes>,
  type: Type,
  options?: PublicIdSchemaOptions,
): PublicIdStandardSchema<PublicId<PublicIds<Prefixes>, Type>>;
/** A Standard Schema for the Public IDs of any registered Resource type. */
export function publicIdSchema<const Prefixes extends PublicIdPrefixes>(
  publicIds: PublicIds<Prefixes>,
  options?: PublicIdSchemaOptions,
): PublicIdStandardSchema<PublicId<PublicIds<Prefixes>>>;
export function publicIdSchema(
  publicIds: PublicIds<PublicIdPrefixes>,
  ...args: (string | PublicIdSchemaOptions | undefined)[]
): PublicIdStandardSchema<AnyPublicId> {
  const { parse, options } = setUpSchema(publicIds, args);
  return {
    "~standard": {
      version: 1,
      vendor: "@usedix/public-id",
      validate(value) {
        const result = parse(value);
        if (result.success) return { value: result.value.id };
        const { code, message } = result.issue;
        return { issues: [{ code, message: options.message ?? message }] };
      },
    },
  };
}
