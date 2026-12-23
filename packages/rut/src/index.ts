import { assertMinBody } from "./body.js";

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
  /** Smallest allowed numeric Body, inclusive. An integer from 1 to 99,999,999. Defaults to 1. */
  readonly minBody?: number | undefined;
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
  invalid_body: "Invalid RUT: the body is out of range.",
  invalid_verifier: "Invalid RUT: the verifier digit does not match.",
  repeated_digits: "Invalid RUT: the body repeats a single digit.",
};

function fail(code: RutIssueCode): ParseRutFailure {
  return { success: false, issue: { code, message: MESSAGES[code] } };
}

/**
 * Thrown by {@link toCanonicalRut}, {@link formatRut} and {@link computeVerifierDigit} on
 * invalid input, and by `inferRutKind` from `@usedix/rut/experimental`. Never contains the
 * submitted value.
 */
export class RutError extends Error {
  override readonly name = "RutError";
  readonly code: RutIssueCode;

  constructor(code: RutIssueCode) {
    super(MESSAGES[code]);
    this.code = code;
  }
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

// Strips leading zeros from a string of digits; null unless 1 to 8 digits and not zero remain.
function toBody(digits: string): string | null {
  const body = digits.replace(/^0+/, "");
  return body.length >= 1 && body.length <= 8 ? body : null;
}

/**
 * Computes the Verifier digit of `body` by modulo 11.
 *
 * `body` must be a string of ASCII digits; leading zeros are ignored, and what remains
 * must be 1 to 8 digits and not zero. Throws {@link RutError} with `invalid_type` or
 * `invalid_body` otherwise.
 */
export function computeVerifierDigit(body: string): VerifierDigit {
  if (typeof body !== "string") throw new RutError("invalid_type");
  if (!/^\d+$/.test(body)) throw new RutError("invalid_body");
  const stripped = toBody(body);
  if (stripped === null) throw new RutError("invalid_body");
  return computeVerifier(stripped);
}

// Compact or dashed body, or correctly grouped thousands followed by a dash.
// Up to 12 raw digits leaves room for zero padding; the Body length is checked after.
const RUT_SHAPE = /^(?:\d{1,12}-?[\dkK]|\d{1,2}\.\d{3}\.\d{3}-[\dkK]|\d{1,3}\.\d{3}-[\dkK])$/;

/**
 * Parses `input` as a RUT and reports invalid input without throwing.
 *
 * Accepts the compact (`123456785`), dashed (`12345678-5`) and dotted (`12.345.678-5`)
 * shapes, after trimming surrounding whitespace. `k` is uppercased and leading zeros
 * are removed from the Body. Anything else, including non-strings, fails with an issue
 * whose message never contains the submitted value.
 * Throws `RangeError` if `minBody` is outside the supported integer range.
 */
export function parseRut(input: unknown, options: RutOptions = {}): ParseRutResult {
  const { minBody } = options;
  assertMinBody(minBody);
  if (typeof input !== "string") return fail("invalid_type");
  const trimmed = input.trim();
  if (!RUT_SHAPE.test(trimmed)) return fail("invalid_format");
  const compact = trimmed.replace(/[.-]/g, "").toUpperCase();
  const body = toBody(compact.slice(0, -1));
  const verifier = compact.slice(-1);
  if (body === null) return fail("invalid_body");
  const expected = computeVerifier(body);
  if (verifier !== expected) return fail("invalid_verifier");
  if (minBody !== undefined && Number(body) < minBody) return fail("invalid_body");
  if (options.rejectRepeatedDigits && /^(\d)\1+$/.test(body)) return fail("repeated_digits");
  return {
    success: true,
    value: { body, verifier: expected, canonical: `${body}${expected}` as CanonicalRut },
  };
}

function parseOrThrow(input: unknown, options: RutOptions | undefined): ParsedRut {
  const result = parseRut(input, options);
  if (!result.success) throw new RutError(result.issue.code);
  return result.value;
}

/**
 * Returns the Canonical RUT of `input` (`123456785`), accepting the same shapes as
 * {@link parseRut}. Throws {@link RutError} with the issue code on invalid input.
 */
export function toCanonicalRut(input: unknown, options?: RutOptions): CanonicalRut {
  return parseOrThrow(input, options).canonical;
}

export interface FormatRutOptions extends RutOptions {
  /** Group the Body's thousands with dots (`12.345.678-5`). Defaults to `true`; `false` yields `12345678-5`. */
  readonly dots?: boolean | undefined;
}

/**
 * Formats `input` as a Display RUT (`12.345.678-5`), or dash-only (`12345678-5`) with
 * `dots: false`. Accepts the same shapes as {@link parseRut} and throws {@link RutError}
 * with the issue code on invalid input.
 */
export function formatRut(input: unknown, options: FormatRutOptions = {}): string {
  const { body, verifier } = parseOrThrow(input, options);
  const shownBody = options.dots === false ? body : body.replace(/\B(?=(\d{3})+$)/g, ".");
  return `${shownBody}-${verifier}`;
}

/** Whether `input` is a valid RUT under the same rules as {@link parseRut}. */
export function isValidRut(input: unknown, options?: RutOptions): boolean {
  return parseRut(input, options).success;
}
