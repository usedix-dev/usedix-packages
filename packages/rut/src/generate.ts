import { computeVerifierDigit, type CanonicalRut } from "./index.js";

/** The largest Body a RUT can have: 8 digits. */
const MAX_BODY = 99_999_999;

/** Draws before giving up on luck and walking to the next allowed Body. */
const MAX_DRAWS = 32;

export interface GenerateRutOptions {
  /** The smallest Body to generate, an integer from 1. Defaults to 1. */
  readonly min?: number | undefined;
  /** The largest Body to generate, an integer up to 99,999,999. Defaults to 99,999,999. */
  readonly max?: number | undefined;
  /**
   * Never generate a Body made of one repeated digit, such as `11111111`, so the result
   * also passes `parseRut` with `rejectRepeatedDigits`. Defaults to `false`.
   */
  readonly rejectRepeatedDigits?: boolean | undefined;
  /**
   * A source of numbers in [0, 1), such as a seeded generator for reproducible fixtures.
   * Defaults to `Math.random`. Not suitable where unpredictability matters.
   */
  readonly random?: (() => number) | undefined;
}

// The same rule `parseRut` applies with `rejectRepeatedDigits`.
function isRepeated(body: number): boolean {
  return /^(\d)\1+$/.test(String(body));
}

function toRut(body: number): CanonicalRut {
  const digits = String(body);
  return `${digits}${computeVerifierDigit(digits)}` as CanonicalRut;
}

/**
 * Generates a valid Canonical RUT whose Body is within `min` and `max`, uniformly, for
 * tests and seed data.
 *
 * Throws a `RangeError` if the range is not integers from 1 to 99,999,999 with
 * `min <= max`, if it holds no allowed Body, or if `random` returns a value outside [0, 1).
 */
export function generateRut(options: GenerateRutOptions = {}): CanonicalRut {
  const { min = 1, max = MAX_BODY, random = Math.random, rejectRepeatedDigits } = options;
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max > MAX_BODY || min > max) {
    throw new RangeError(
      "generateRut: min and max must be integers with 1 <= min <= max <= 99,999,999.",
    );
  }
  const size = max - min + 1;
  const draw = (): number => {
    const value = random();
    if (!(value >= 0 && value < 1))
      throw new RangeError("generateRut: random must return a number in [0, 1).");
    return min + Math.floor(value * size);
  };

  let body = draw();
  if (rejectRepeatedDigits !== true || !isRepeated(body)) return toRut(body);
  // Drawing again keeps the result uniform; repeated Bodies are rare, so this ends fast.
  for (let attempt = 1; attempt < MAX_DRAWS; attempt++) {
    body = draw();
    if (!isRepeated(body)) return toRut(body);
  }
  // A tiny range, or a constant random source: walk to the next allowed Body, wrapping.
  for (let step = 1; step < size; step++) {
    const next = min + ((body - min + step) % size);
    if (!isRepeated(next)) return toRut(next);
  }
  throw new RangeError("generateRut: the range holds only repeated-digit Bodies.");
}
