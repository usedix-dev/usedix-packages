import { describe, expect, it } from "vitest";
import { computeVerifierDigit, formatRut, RutError, toCanonicalRut } from "@usedix/rut";

function thrownBy(fn: () => unknown): RutError {
  try {
    fn();
  } catch (error) {
    if (error instanceof RutError) return error;
    throw error;
  }
  throw new Error("expected a RutError to be thrown");
}

describe("RutError", () => {
  it("is an Error with a stable name and code", () => {
    const error = thrownBy(() => toCanonicalRut("12345678-4"));
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("RutError");
    expect(error.code).toBe("invalid_verifier");
  });

  const secrets = [
    "98765432-1",
    "98.765.432-K",
    "private-identifier-98765432",
    "987654321-0",
    "00000000-0",
    "22.222.222-2",
  ];

  it.each(secrets)("never includes the submitted value %s when throwing", (input) => {
    const options = { rejectRepeatedDigits: true };
    for (const error of [
      thrownBy(() => toCanonicalRut(input, options)),
      thrownBy(() => formatRut(input, options)),
      thrownBy(() => formatRut(input, { ...options, dots: false })),
    ]) {
      const serialized = `${error.message} ${String(error)} ${JSON.stringify(error)}`;
      expect(serialized).not.toContain(input);
      expect(serialized).not.toMatch(/\d{4,}/);
    }
  });

  it.each(["987654321", "1234567a"])(
    "never includes the submitted Body %s in computeVerifierDigit errors",
    (body) => {
      const error = thrownBy(() => computeVerifierDigit(body));
      expect(`${error.message} ${String(error)} ${JSON.stringify(error)}`).not.toMatch(/\d{4,}/);
    },
  );
});
