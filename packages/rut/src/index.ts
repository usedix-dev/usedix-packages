declare const canonicalRutBrand: unique symbol;

/** A valid RUT as Body followed by Verifier digit, uppercase, no separators: `123456785`. */
export type CanonicalRut = string & { readonly [canonicalRutBrand]: true };

/** The trailing character of a RUT, derived from the Body by modulo 11. */
export type VerifierDigit = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "K";

/** A successfully parsed RUT. */
export interface ParsedRut {
  /** Digits before the Verifier digit, without separators or leading zeros. */
  readonly body: string;
  readonly verifier: VerifierDigit;
  readonly canonical: CanonicalRut;
}

export interface RutOptions {
  /**
   * Reject Bodies made of one repeated digit, such as `11111111`, as a business rule.
   * They are mathematically valid, so this is off by default.
   */
  readonly rejectRepeatedDigits?: boolean | undefined;
}

/** Machine-readable reason a value is not a valid RUT. */
export type RutIssueCode =
  | "invalid_type"
  | "invalid_format"
  | "invalid_body"
  | "invalid_verifier"
  | "repeated_digits";

/** Why parsing failed. Never contains the submitted value. */
export interface RutIssue {
  readonly code: RutIssueCode;
  readonly message: string;
}

export interface ParseRutSuccess {
  readonly success: true;
  readonly value: ParsedRut;
}

export interface ParseRutFailure {
  readonly success: false;
  readonly issue: RutIssue;
}

export type ParseRutResult = ParseRutSuccess | ParseRutFailure;

const MESSAGES: Record<RutIssueCode, string> = {
  invalid_type: "Invalid RUT: expected a string.",
  invalid_format: "Invalid RUT: unrecognized format.",
  invalid_body: "Invalid RUT: the body must be 1 to 8 digits and not zero.",
  invalid_verifier: "Invalid RUT: the verifier digit does not match.",
  repeated_digits: "Invalid RUT: the body repeats a single digit.",
};

function fail(code: RutIssueCode): ParseRutFailure {
  return { success: false, issue: { code, message: MESSAGES[code] } };
}

// Verifier digit for each weighted-sum remainder modulo 11 (0 -> "0", 1 -> "K", 2 -> "9", ...).
const VERIFIER_BY_REMAINDER = ["0", "K", "9", "8", "7", "6", "5", "4", "3", "2", "1"] as const;

function computeVerifier(body: string): VerifierDigit {
  let sum = 0;
  let multiplier = 2;
  for (let i = body.length - 1; i >= 0; i--) {
    sum += (body.charCodeAt(i) - 48) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }
  return VERIFIER_BY_REMAINDER[sum % 11]!;
}

// Compact or dashed body, or correctly grouped thousands followed by a dash.
// Up to 12 raw digits leaves room for zero padding; the Body length is checked after.
const RUT_SHAPE = /^(?:\d{1,12}-?[\dkK]|\d{1,2}\.\d{3}\.\d{3}-[\dkK]|\d{1,3}\.\d{3}-[\dkK])$/;

/**
 * Parses `input` as a RUT without throwing.
 *
 * Accepts the compact (`123456785`), dashed (`12345678-5`) and dotted (`12.345.678-5`)
 * shapes, after trimming surrounding whitespace. `k` is uppercased and leading zeros
 * are removed from the Body. Anything else, including non-strings, fails with an issue
 * whose message never contains the submitted value.
 */
export function parseRut(input: unknown, options: RutOptions = {}): ParseRutResult {
  if (typeof input !== "string") return fail("invalid_type");
  const trimmed = input.trim();
  if (!RUT_SHAPE.test(trimmed)) return fail("invalid_format");
  const compact = trimmed.replace(/[.-]/g, "").toUpperCase();
  const body = compact.slice(0, -1).replace(/^0+/, "");
  const verifier = compact.slice(-1);
  if (body.length === 0 || body.length > 8) return fail("invalid_body");
  const expected = computeVerifier(body);
  if (verifier !== expected) return fail("invalid_verifier");
  if (options.rejectRepeatedDigits && /^(\d)\1+$/.test(body)) return fail("repeated_digits");
  return {
    success: true,
    value: { body, verifier: expected, canonical: `${body}${expected}` as CanonicalRut },
  };
}

/** Whether `input` is a valid RUT under the same rules as {@link parseRut}. */
export function isValidRut(input: unknown, options?: RutOptions): boolean {
  return parseRut(input, options).success;
}
