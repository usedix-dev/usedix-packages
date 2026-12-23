/** The largest Body a RUT can have: 8 digits. */
export const MAX_BODY = 99_999_999;

/** Checks the configured lower bound before applying it to a Body. */
export function assertMinBody(minBody: number | undefined): void {
  if (minBody !== undefined && (!Number.isInteger(minBody) || minBody < 1 || minBody > MAX_BODY)) {
    throw new RangeError("minBody must be an integer from 1 to 99,999,999.");
  }
}
