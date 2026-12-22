import { describe, expect, it } from "vitest";
import { formatRut, toCanonicalRut } from "@usedix/rut";

describe("formatRut", () => {
  it.each([
    ["123456785", "12.345.678-5"],
    ["12345678-5", "12.345.678-5"],
    [" 12.345.678-5 ", "12.345.678-5"],
    ["1000005k", "1.000.005-K"],
    ["3456781", "345.678-1"],
    ["100000-4", "100.000-4"],
    ["10000-5", "10.000-5"],
    ["1000-6", "1.000-6"],
    ["999-7", "999-7"],
    ["6k", "6-K"],
    ["00000019", "1-9"],
  ])("formats %j as the Display RUT %s by default", (input, display) => {
    expect(formatRut(input)).toBe(display);
  });

  it.each([
    ["12.345.678-5", "12345678-5"],
    ["1.000.005-k", "1000005-K"],
    ["6K", "6-K"],
  ])("formats %j as %s with dots: false", (input, dashed) => {
    expect(formatRut(input, { dots: false })).toBe(dashed);
  });

  it.each([
    ["12.345.678-5", "123456785"],
    ["1.000.005-K", "1000005K"],
    ["6-K", "6K"],
    ["345.678-1", "3456781"],
  ])("is idempotent for the Display RUT %s", (display) => {
    expect(formatRut(display)).toBe(display);
  });

  it.each([
    ["12.345.678-5", "123456785"],
    ["1.000.005-K", "1000005K"],
    ["6-K", "6K"],
    ["345.678-1", "3456781"],
  ])("round-trips the Display RUT %s through the Canonical RUT %s", (display, canonical) => {
    expect(toCanonicalRut(display)).toBe(canonical);
    expect(formatRut(canonical)).toBe(display);
  });

  it.each(["12345678-5", "1000005-K", "6-K"])("is idempotent with dots: false for %s", (dashed) => {
    expect(formatRut(dashed, { dots: false })).toBe(dashed);
  });

  it.each([
    [undefined, "invalid_type"],
    ["12 345 678-5", "invalid_format"],
    ["000-0", "invalid_body"],
    ["12.345.678-K", "invalid_verifier"],
  ])("throws RutError for %o with code %s", (input, code) => {
    expect(() => formatRut(input)).toThrow(expect.objectContaining({ name: "RutError", code }));
  });

  it("accepts repeated-digit Bodies by default", () => {
    expect(formatRut("111111111")).toBe("11.111.111-1");
  });

  it.each([true, false])(
    "throws repeated_digits when rejecting repeated digits (dots: %s)",
    (dots) => {
      expect(() => formatRut("111111111", { dots, rejectRepeatedDigits: true })).toThrow(
        expect.objectContaining({ name: "RutError", code: "repeated_digits" }),
      );
    },
  );
});
