import { describe, expect, it } from "vitest";
import { toCanonicalRut } from "@usedix/rut";

describe("toCanonicalRut", () => {
  it.each([
    ["12.345.678-5", "123456785"],
    ["12345678-5", "123456785"],
    ["123456785", "123456785"],
    [" 1.000.005-k ", "1000005K"],
    ["01.000.013-0", "10000130"],
    ["6-k", "6K"],
  ])("canonicalises %j to %s", (input, canonical) => {
    expect(toCanonicalRut(input)).toBe(canonical);
  });

  it.each(["12.345.678-5", "1000005-k", "6-K", "00000006k"])("is idempotent for %s", (input) => {
    const once = toCanonicalRut(input);
    expect(toCanonicalRut(once)).toBe(once);
  });

  it.each([
    [null, "invalid_type"],
    [123456785, "invalid_type"],
    ["", "invalid_format"],
    ["12..345.678-5", "invalid_format"],
    ["0-0", "invalid_body"],
    ["12345678-4", "invalid_verifier"],
  ])("throws RutError for %o with code %s", (input, code) => {
    expect(() => toCanonicalRut(input)).toThrow(
      expect.objectContaining({ name: "RutError", code }),
    );
  });

  it("accepts repeated-digit Bodies by default", () => {
    expect(toCanonicalRut("11.111.111-1")).toBe("111111111");
  });

  it("throws repeated_digits when rejecting repeated digits", () => {
    expect(() => toCanonicalRut("11.111.111-1", { rejectRepeatedDigits: true })).toThrow(
      expect.objectContaining({ name: "RutError", code: "repeated_digits" }),
    );
  });
});
