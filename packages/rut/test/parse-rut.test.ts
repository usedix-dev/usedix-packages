import { describe, expect, it } from "vitest";
import { parseRut } from "@usedix/rut";

describe("parseRut", () => {
  it("parses a valid RUT into its Body, Verifier digit and Canonical RUT", () => {
    expect(parseRut("12345678-5")).toEqual({
      success: true,
      value: { body: "12345678", verifier: "5", canonical: "123456785" },
    });
  });

  it.each([
    ["1000005-K", "1000005", "K"],
    ["1000013-0", "1000013", "0"],
    ["6-K", "6", "K"],
  ])("accepts %s, whose Verifier digit is K or 0", (input, body, verifier) => {
    expect(parseRut(input)).toEqual({
      success: true,
      value: { body, verifier, canonical: `${body}${verifier}` },
    });
  });

  it.each([
    ["12.345.678-5", "123456785"],
    ["123456785", "123456785"],
    [" 12345678-5\t", "123456785"],
    ["1.000.005-k", "1000005K"],
    ["1000005k", "1000005K"],
    ["01.000.005-k", "1000005K"],
    ["00000006-k", "6K"],
    ["345.678-1", "3456781"],
    ["000000001-9", "19"],
    ["000000000001-9", "19"],
  ])("accepts %s as Canonical RUT %s", (input, canonical) => {
    const result = parseRut(input);
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.value.canonical).toBe(canonical);
  });

  it.each(["12345678-4", "12345678-K", "1000005-0"])(
    "rejects %s with invalid_verifier",
    (input) => {
      expect(parseRut(input)).toMatchObject({
        success: false,
        issue: { code: "invalid_verifier" },
      });
    },
  );

  it.each([
    "",
    "   ",
    "-",
    "5",
    "abc12345678-5",
    "12345678-5x",
    "12..345.678-5",
    "1.2345678-5",
    "12.345678-5",
    "123.456.789-5",
    "12.345.678",
    "12.345.6785",
    "12 345678-5",
    "12345678 -5",
    "12345678--5",
    "12345678-55",
    "-123456785",
    "12345678-X",
    "0000000000001-9",
    "１２３４５６７８-5",
  ])("rejects %j with invalid_format", (input) => {
    expect(parseRut(input)).toMatchObject({ success: false, issue: { code: "invalid_format" } });
  });

  it.each(["0-0", "00000000-0", "000-0", "123456789-0", "100000000-5"])(
    "rejects %s with invalid_body",
    (input) => {
      expect(parseRut(input)).toMatchObject({ success: false, issue: { code: "invalid_body" } });
    },
  );

  it.each([null, undefined, 123456785, 12345678n, {}, ["12345678-5"], new String("12345678-5")])(
    "rejects non-string %o with invalid_type",
    (input) => {
      expect(parseRut(input)).toMatchObject({ success: false, issue: { code: "invalid_type" } });
    },
  );

  it("accepts repeated-digit Bodies by default", () => {
    expect(parseRut("11.111.111-1").success).toBe(true);
  });

  it("accepts a one-digit Body when no minimum is set", () => {
    expect(parseRut("1-9").success).toBe(true);
  });

  it.each([0, 1.5, Number.NaN, 100_000_000])("throws for an invalid minBody of %s", (minBody) => {
    expect(() => parseRut("1-9", { minBody })).toThrow(RangeError);
  });

  it("rejects repeated-digit Bodies with repeated_digits when asked", () => {
    expect(parseRut("11.111.111-1", { rejectRepeatedDigits: true })).toMatchObject({
      success: false,
      issue: { code: "repeated_digits" },
    });
  });

  it("still accepts other valid RUTs when rejecting repeated digits", () => {
    expect(parseRut("12.345.678-5", { rejectRepeatedDigits: true }).success).toBe(true);
  });

  it.each([
    "98765432-1",
    "98.765.432-K",
    "private-identifier-98765432",
    "987654321-0",
    "00000000-0",
    "22.222.222-2",
  ])("never includes the submitted value %s in the issue", (input) => {
    const result = parseRut(input, { rejectRepeatedDigits: true });
    expect(result.success).toBe(false);
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain(input);
    expect(serialized).not.toMatch(/\d{4,}/);
  });
});
