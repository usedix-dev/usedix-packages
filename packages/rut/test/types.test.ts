import { describe, expectTypeOf, it } from "vitest";
import {
  parseRut,
  type CanonicalRut,
  type ParseRutFailure,
  type ParseRutResult,
  type ParseRutSuccess,
  type RutIssueCode,
  type VerifierDigit,
} from "@usedix/rut";

describe("public types", () => {
  it("types the Verifier digit as 0-9 or K", () => {
    expectTypeOf<VerifierDigit>().toEqualTypeOf<
      "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "K"
    >();
  });

  it("exposes each branch of the result under its own name", () => {
    expectTypeOf<ParseRutSuccess | ParseRutFailure>().toEqualTypeOf<ParseRutResult>();
  });

  it("narrows a parse result on success", () => {
    const result = parseRut("12345678-5");
    if (result.success) {
      expectTypeOf(result).toEqualTypeOf<ParseRutSuccess>();
      expectTypeOf(result.value.verifier).toEqualTypeOf<VerifierDigit>();
      expectTypeOf(result.value.canonical).toEqualTypeOf<CanonicalRut>();
    } else {
      expectTypeOf(result).toEqualTypeOf<ParseRutFailure>();
      expectTypeOf(result.issue.code).toEqualTypeOf<RutIssueCode>();
    }
  });
});
