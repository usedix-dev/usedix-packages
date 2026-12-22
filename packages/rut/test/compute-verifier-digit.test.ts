import { describe, expect, it } from "vitest";
import { computeVerifierDigit } from "@usedix/rut";

describe("computeVerifierDigit", () => {
  it.each([
    ["12345678", "5"],
    ["1000005", "K"],
    ["6", "K"],
    ["1000013", "0"],
    ["1", "9"],
    ["11111111", "1"],
    ["99999999", "9"],
    ["00000006", "K"],
  ])("computes the Verifier digit of Body %s as %s", (body, verifier) => {
    expect(computeVerifierDigit(body)).toBe(verifier);
  });

  it.each(["", "0", "000", "123456789", "12.345.678", "1234567a", " 1234567", "-1", "１２３"])(
    "throws RutError invalid_body for %j",
    (body) => {
      expect(() => computeVerifierDigit(body)).toThrow(
        expect.objectContaining({ name: "RutError", code: "invalid_body" }),
      );
    },
  );

  it.each([null, undefined, 12345678, {}])("throws RutError invalid_type for %o", (body) => {
    expect(() => computeVerifierDigit(body as never)).toThrow(
      expect.objectContaining({ name: "RutError", code: "invalid_type" }),
    );
  });
});
