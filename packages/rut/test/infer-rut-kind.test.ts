import { describe, expect, it } from "vitest";
import { RutError } from "@usedix/rut";
import { LEGAL_ENTITY_BODY_THRESHOLD, inferRutKind } from "@usedix/rut/experimental";

describe("inferRutKind (experimental)", () => {
  it("puts the threshold at a Body of 50,000,000", () => {
    expect(LEGAL_ENTITY_BODY_THRESHOLD).toBe(50_000_000);
  });

  it.each([
    ["12.345.678-5", "natural-person"],
    ["49.999.999-2", "natural-person"],
    ["50.000.000-7", "legal-entity"],
    ["760864285", "legal-entity"],
  ])("infers %s as a %s", (input, kind) => {
    expect(inferRutKind(input)).toBe(kind);
  });

  it.each([
    [123456785, "invalid_type"],
    ["12.345.678", "invalid_format"],
    ["50.000.000-6", "invalid_verifier"],
  ])("throws a RutError for %o with the code %s", (input, code) => {
    expect(() => inferRutKind(input)).toThrow(expect.objectContaining({ name: "RutError", code }));
  });

  it("throws a RutError instance", () => {
    expect(() => inferRutKind("x")).toThrow(RutError);
  });

  it("honours rejectRepeatedDigits", () => {
    expect(() => inferRutKind("77.777.777-7", { rejectRepeatedDigits: true })).toThrow(
      expect.objectContaining({ code: "repeated_digits" }),
    );
  });
});
