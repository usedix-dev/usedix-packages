// Internal: shared by the schema-library adapters, never exported as a subpath.
import { parseRut, type CanonicalRut, type RutIssue, type RutOptions } from "./index.js";

/** Picks what an adapter schema outputs for a valid RUT. */
export type PickOutput<Output> = (input: string, canonical: CanonicalRut) => Output;

/** For `rutSchema`: the value exactly as given. */
export const pickInput: PickOutput<string> = (input) => input;

/** For `canonicalRutSchema`: the Canonical RUT. */
export const pickCanonical: PickOutput<CanonicalRut> = (_input, canonical) => canonical;

/** The core's parse result, with the adapter's output in place of the parsed RUT. */
export type AdapterResult<Output> =
  | { readonly success: true; readonly value: Output }
  | { readonly success: false; readonly issue: RutIssue };

/** Validates `value` with the core and maps a valid RUT to the adapter's output. */
export function validateRut<Output>(
  value: unknown,
  options: RutOptions,
  toOutput: PickOutput<Output>,
): AdapterResult<Output> {
  const result = parseRut(value, options);
  if (!result.success) return { success: false, issue: result.issue };
  // parseRut only succeeds for strings.
  return { success: true, value: toOutput(value as string, result.value.canonical) };
}
