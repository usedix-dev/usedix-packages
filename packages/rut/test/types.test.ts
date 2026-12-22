import type { StandardSchemaV1 } from "@standard-schema/spec";
import { describe, expectTypeOf, it } from "vitest";
import {
  computeVerifierDigit,
  formatRut,
  parseRut,
  toCanonicalRut,
  type CanonicalRut,
  type FormatRutOptions,
  type RutError,
  type RutOptions,
  type ParseRutFailure,
  type ParseRutResult,
  type ParseRutSuccess,
  type RutIssueCode,
  type VerifierDigit,
} from "@usedix/rut";
import { canonicalRutSchema, rutSchema } from "@usedix/rut/standard-schema";

describe("public types", () => {
  it("types the Verifier digit as 0-9 or K", () => {
    expectTypeOf<VerifierDigit>().toEqualTypeOf<
      "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "K"
    >();
  });

  it("exposes each branch of the result under its own name", () => {
    expectTypeOf<ParseRutSuccess | ParseRutFailure>().toEqualTypeOf<ParseRutResult>();
  });

  it("brands the output of toCanonicalRut", () => {
    expectTypeOf(toCanonicalRut).returns.toEqualTypeOf<CanonicalRut>();
    expectTypeOf<string>().not.toExtend<CanonicalRut>();
  });

  it("types the Verifier digit returned by computeVerifierDigit", () => {
    expectTypeOf(computeVerifierDigit).returns.toEqualTypeOf<VerifierDigit>();
  });

  it("types the code of a RutError", () => {
    expectTypeOf<RutError["code"]>().toEqualTypeOf<RutIssueCode>();
  });

  it("accepts dots alongside the shared options in formatRut", () => {
    expectTypeOf(formatRut).parameter(1).toEqualTypeOf<FormatRutOptions | undefined>();
    expectTypeOf<RutOptions>().toExtend<FormatRutOptions>();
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

describe("Standard Schema types", () => {
  it("satisfies the official Standard Schema v1 interface", () => {
    expectTypeOf(rutSchema()).toExtend<StandardSchemaV1<string, string>>();
    expectTypeOf(canonicalRutSchema()).toExtend<StandardSchemaV1<string, CanonicalRut>>();
  });

  it("infers the output of each schema", () => {
    expectTypeOf<
      StandardSchemaV1.InferOutput<ReturnType<typeof rutSchema>>
    >().toEqualTypeOf<string>();
    expectTypeOf<
      StandardSchemaV1.InferOutput<ReturnType<typeof canonicalRutSchema>>
    >().toEqualTypeOf<CanonicalRut>();
  });

  it("infers a string input for each schema", () => {
    expectTypeOf<
      StandardSchemaV1.InferInput<ReturnType<typeof rutSchema>>
    >().toEqualTypeOf<string>();
    expectTypeOf<
      StandardSchemaV1.InferInput<ReturnType<typeof canonicalRutSchema>>
    >().toEqualTypeOf<string>();
  });

  it("types the core issue code on every issue", () => {
    const result = canonicalRutSchema()["~standard"].validate("12345678-5");
    if (result.issues) {
      expectTypeOf(result.issues[0]!.code).toEqualTypeOf<RutIssueCode>();
    } else {
      expectTypeOf(result.value).toEqualTypeOf<CanonicalRut>();
    }
  });
});
