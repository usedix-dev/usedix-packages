// Internal: shared by the schema-library adapters, never exported as a subpath.
import type {
  ParsePublicIdResult,
  PublicId,
  PublicIdPrefixes,
  PublicIdRegistry,
  PublicIds,
} from "./index.js";

/** The Public IDs of a registry whose Prefixes are not known. */
export type AnyPublicId = PublicId<PublicIdRegistry>;

export interface SchemaSetup<Options extends object> {
  readonly parse: (value: unknown) => ParsePublicIdResult<PublicIdRegistry>;
  readonly options: Partial<Options>;
}

/**
 * Resolves what follows the registry in `publicIdSchema(publicIds, type?, options?)`. Throws a `RangeError` on an
 * unregistered Resource type, including an explicit `undefined`.
 */
export function setUpSchema<Options extends object>(
  publicIds: PublicIds<PublicIdPrefixes>,
  args: readonly (string | Options | undefined)[],
): SchemaSetup<Options> {
  const [first, second] = args;
  if (args.length === 0 || (typeof first === "object" && first !== null)) {
    return { parse: (value) => publicIds.parse(value), options: (first ?? {}) as Options };
  }
  const type = first as string;
  // The core throws on an unregistered type: do it when the schema is created, not when used.
  publicIds.parse(undefined, type);
  return { parse: (value) => publicIds.parse(value, type), options: (second ?? {}) as Options };
}
