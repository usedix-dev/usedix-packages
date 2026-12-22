/**
 * Unofficial helpers. Everything here is exempt from semver: it may change or be removed
 * in a minor release. See ADR-0002.
 */
import { parseRut, RutError, type RutOptions } from "./index.js";

/**
 * The Body from which {@link inferRutKind} guesses a Legal entity: 50,000,000.
 *
 * @experimental An unofficial convention, not a rule published by the SII or the Registro
 * Civil. Exempt from semver: it may change or be removed in a minor release.
 */
export const LEGAL_ENTITY_BODY_THRESHOLD = 50_000_000;

/**
 * The Inferred kind of a RUT's holder.
 *
 * @experimental An unofficial guess, not a classification any authority publishes.
 * Exempt from semver: it may change or be removed in a minor release.
 */
export type InferredRutKind = "natural-person" | "legal-entity";

/**
 * Guesses from the size of the Body alone whether a RUT belongs to a Natural person or a
 * Legal entity: `legal-entity` from {@link LEGAL_ENTITY_BODY_THRESHOLD}, `natural-person`
 * below it. Throws a `RutError` with the issue code on invalid input.
 *
 * @experimental Not an official classification: no authority publishes this rule, and
 * some holders fall on the other side of it. Never base compliance or legal decisions on
 * it. Exempt from semver: it may change or be removed in a minor release.
 */
export function inferRutKind(input: unknown, options?: RutOptions): InferredRutKind {
  const result = parseRut(input, options);
  if (!result.success) throw new RutError(result.issue.code);
  return Number(result.value.body) >= LEGAL_ENTITY_BODY_THRESHOLD
    ? "legal-entity"
    : "natural-person";
}
