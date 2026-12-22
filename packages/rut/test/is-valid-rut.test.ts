import { describe, expect, it } from "vitest";
import { isValidRut } from "@usedix/rut";

describe("isValidRut", () => {
  it.each(["12.345.678-5", "123456785", "1000005-k"])("returns true for %s", (input) => {
    expect(isValidRut(input)).toBe(true);
  });

  it.each([null, 123456785, "", "12345678-4", "12..345.678-5", "0-0"])(
    "returns false for %o",
    (input) => {
      expect(isValidRut(input)).toBe(false);
    },
  );

  it("honours rejectRepeatedDigits", () => {
    expect(isValidRut("11.111.111-1")).toBe(true);
    expect(isValidRut("11.111.111-1", { rejectRepeatedDigits: true })).toBe(false);
  });
});
