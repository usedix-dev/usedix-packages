/** Maps each Resource type to its Prefix: `{ user: "usr", workspace: "wsp" }`. */
export type PublicIdPrefixes = Readonly<Record<string, string>>;

/** Anything carrying a registry's Prefixes, such as `typeof publicIds`. */
export interface PublicIdRegistry {
  readonly prefixes: PublicIdPrefixes;
}

/** The Resource types of a registry: `ResourceType<typeof publicIds>` is `"user" | "workspace"`. */
export type ResourceType<Registry extends PublicIdRegistry> = keyof Registry["prefixes"] & string;

/**
 * The Public IDs of one Resource type, `PublicId<typeof publicIds, "user">`, or of any
 * registered one, `PublicId<typeof publicIds>`. A template literal (`usr_${string}`), so it
 * checks the Prefix but not the Random part: validate untrusted strings with `parse` or `is`.
 */
export type PublicId<
  Registry extends PublicIdRegistry,
  Type extends ResourceType<Registry> = ResourceType<Registry>,
> = `${Registry["prefixes"][Type]}_${string}`;

/** A successfully parsed Public ID. A union over `Type`, so checking `type` narrows `id`. */
export type ParsedPublicId<
  Registry extends PublicIdRegistry,
  Type extends ResourceType<Registry> = ResourceType<Registry>,
> = {
  [Key in Type]: { readonly id: PublicId<Registry, Key>; readonly type: Key };
}[Type];

/** Machine-readable reason a value is not an expected Public ID. */
export type PublicIdIssueCode = "invalid_type" | "invalid_format" | "unexpected_prefix";

/** Why parsing failed. Never contains the submitted value. */
export interface PublicIdIssue {
  readonly code: PublicIdIssueCode;
  readonly message: string;
}

export interface ParsePublicIdSuccess<
  Registry extends PublicIdRegistry,
  Type extends ResourceType<Registry> = ResourceType<Registry>,
> {
  readonly success: true;
  readonly value: ParsedPublicId<Registry, Type>;
}

export interface ParsePublicIdFailure {
  readonly success: false;
  readonly issue: PublicIdIssue;
}

export type ParsePublicIdResult<
  Registry extends PublicIdRegistry,
  Type extends ResourceType<Registry> = ResourceType<Registry>,
> = ParsePublicIdSuccess<Registry, Type> | ParsePublicIdFailure;

/**
 * A registry of Resource types, created by {@link definePublicIds}. Its functions can be
 * detached. They throw a `RangeError` when given a Resource type that is not registered.
 */
export interface PublicIds<Prefixes extends PublicIdPrefixes> {
  /** The registered Resource types, in the order they were declared. */
  readonly types: readonly ResourceType<PublicIds<Prefixes>>[];
  /** The Prefix of each Resource type. */
  readonly prefixes: Prefixes;

  /** Generates a Public ID for `type` from the platform's cryptographic random source. */
  generate<Type extends keyof Prefixes & string>(
    this: void,
    type: Type,
  ): PublicId<PublicIds<Prefixes>, Type>;

  /** Whether `value` is a Public ID of `type`. */
  is<Type extends keyof Prefixes & string>(
    this: void,
    value: unknown,
    type: Type,
  ): value is PublicId<PublicIds<Prefixes>, Type>;
  /** Whether `value` is a Public ID of any registered Resource type. */
  is(this: void, value: unknown): value is PublicId<PublicIds<Prefixes>>;

  /** Parses `value` as a Public ID of `type`, reporting invalid input without throwing. */
  parse<Type extends keyof Prefixes & string>(
    this: void,
    value: unknown,
    type: Type,
  ): ParsePublicIdResult<PublicIds<Prefixes>, Type>;
  /**
   * Parses `value` as a Public ID of any registered Resource type, reporting invalid input
   * without throwing.
   */
  parse(this: void, value: unknown): ParsePublicIdResult<PublicIds<Prefixes>>;
}

const MESSAGES: Record<PublicIdIssueCode, string> = {
  invalid_type: "Invalid public ID: expected a string.",
  invalid_format: "Invalid public ID: unrecognized format.",
  unexpected_prefix: "Invalid public ID: unexpected prefix.",
};

function fail(code: PublicIdIssueCode): ParsePublicIdFailure {
  return { success: false, issue: { code, message: MESSAGES[code] } };
}

// Digits and letters without 0, I, O and l, which are easy to confuse.
const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const RANDOM_LENGTH = 12;
// The largest multiple of 58 a byte can hold: a `%` over higher bytes would favour the
// first characters of the alphabet, so those bytes are discarded.
const BYTE_LIMIT = 232;

const PREFIX_SHAPE = /^[a-z][a-z0-9]{0,7}$/;
const PUBLIC_ID_SHAPE = /^([a-z][a-z0-9]{0,7})_[1-9A-HJ-NP-Za-km-z]{12}$/;

function generateRandomPart(): string {
  // A few more bytes than needed, so one draw is nearly always enough.
  const bytes = new Uint8Array(RANDOM_LENGTH + 8);
  let part = "";
  while (part.length < RANDOM_LENGTH) {
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte < BYTE_LIMIT && part.length < RANDOM_LENGTH) part += ALPHABET[byte % 58]!;
    }
  }
  return part;
}

// Indexes Resource types by Prefix, or throws one error that lists every problem.
function indexByPrefix(entries: readonly (readonly [string, string])[]): Map<string, string> {
  const typesByPrefix = new Map<string, string[]>();
  const problems: string[] = [];
  for (const [type, prefix] of entries) {
    if (typeof prefix !== "string" || !PREFIX_SHAPE.test(prefix)) {
      problems.push(
        `${JSON.stringify(type)}: a prefix must be 1 to 8 lowercase letters or digits, starting with a letter`,
      );
    }
    typesByPrefix.set(prefix, [...(typesByPrefix.get(prefix) ?? []), type]);
  }
  for (const [prefix, types] of typesByPrefix) {
    if (types.length > 1) {
      const names = types.map((type) => JSON.stringify(type)).join(", ");
      problems.push(`${names}: share the prefix ${JSON.stringify(prefix)}`);
    }
  }
  if (problems.length > 0) {
    throw new RangeError(`definePublicIds: invalid prefixes.\n- ${problems.join("\n- ")}`);
  }
  return new Map(entries.map(([type, prefix]) => [prefix, type]));
}

/**
 * Creates the registry of a project's Public IDs from the Prefix of each Resource type.
 *
 * A Prefix is 1 to 8 lowercase ASCII letters or digits, starting with a letter, and belongs
 * to one Resource type. Throws a `RangeError` that lists every invalid or duplicate Prefix;
 * it never trims or rewrites one.
 */
export function definePublicIds<const Prefixes extends PublicIdPrefixes>(
  prefixes: Prefixes,
): PublicIds<Prefixes> {
  // Maps, not object lookups: a Resource type may be named like a built-in (`constructor`).
  const entries = Object.entries(prefixes);
  const typeByPrefix = indexByPrefix(entries);
  const prefixByType = new Map(entries);

  const prefixOf = (type: string): string => {
    const prefix = prefixByType.get(type);
    if (prefix === undefined) {
      throw new RangeError(
        `Public IDs: ${JSON.stringify(type)} is not a registered resource type.`,
      );
    }
    return prefix;
  };

  // `type` is a rest parameter, so an explicit `undefined` throws like any unregistered
  // Resource type instead of silently accepting them all.
  const parse = (value: unknown, ...args: string[]): ParsePublicIdResult<PublicIdRegistry> => {
    const expected = args.length > 0 ? prefixOf(args[0]!) : undefined;
    if (typeof value !== "string") return fail("invalid_type");
    const prefix = PUBLIC_ID_SHAPE.exec(value)?.[1];
    if (prefix === undefined) return fail("invalid_format");
    const type = typeByPrefix.get(prefix);
    if (type === undefined || (expected !== undefined && prefix !== expected)) {
      return fail("unexpected_prefix");
    }
    return { success: true, value: { id: value as `${string}_${string}`, type } };
  };

  const publicIds = {
    types: Object.freeze([...prefixByType.keys()]),
    prefixes: Object.freeze({ ...prefixes }),
    generate: (type: string) => `${prefixOf(type)}_${generateRandomPart()}`,
    is: (value: unknown, ...args: string[]) => parse(value, ...args).success,
    parse,
  };
  // The implementation works on plain strings; the interface ties them to `Prefixes`.
  return publicIds as unknown as PublicIds<Prefixes>;
}
