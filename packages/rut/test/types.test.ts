import type { StandardSchemaV1 } from "@standard-schema/spec";
import type Joi from "joi";
import * as v from "valibot";
import { describe, expectTypeOf, it } from "vitest";
import * as z from "zod";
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
import { inferRutKind } from "@usedix/rut/experimental";
import { generateRut } from "@usedix/rut/generate";
import {
  canonicalRutSchema as joiCanonicalRutSchema,
  rutSchema as joiRutSchema,
} from "@usedix/rut/joi";
import { canonicalRutSchema, rutSchema } from "@usedix/rut/standard-schema";
import {
  canonicalRutSchema as valibotCanonicalRutSchema,
  rutSchema as valibotRutSchema,
} from "@usedix/rut/valibot";
import {
  canonicalRutSchema as zodCanonicalRutSchema,
  isRutZodIssue,
  rutSchema as zodRutSchema,
} from "@usedix/rut/zod";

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

describe("Valibot types", () => {
  it("is a Valibot schema with a string input", () => {
    expectTypeOf(valibotRutSchema()).toExtend<v.GenericSchema<string, string>>();
    expectTypeOf(valibotCanonicalRutSchema()).toExtend<v.GenericSchema<string, CanonicalRut>>();
  });

  it("infers the output of each schema", () => {
    expectTypeOf<v.InferOutput<ReturnType<typeof valibotRutSchema>>>().toEqualTypeOf<string>();
    expectTypeOf<
      v.InferOutput<ReturnType<typeof valibotCanonicalRutSchema>>
    >().toEqualTypeOf<CanonicalRut>();
  });

  it("types the Canonical RUT inside v.object", () => {
    const schema = v.object({ rut: valibotCanonicalRutSchema() });
    expectTypeOf<v.InferOutput<typeof schema>>().toEqualTypeOf<{ rut: CanonicalRut }>();
  });

  it("types the core issue code on its issues", () => {
    expectTypeOf<
      v.InferIssue<ReturnType<typeof valibotRutSchema>>["code"]
    >().toEqualTypeOf<RutIssueCode>();
  });
});

describe("Zod types", () => {
  it("takes a string as input", () => {
    expectTypeOf<z.input<ReturnType<typeof zodRutSchema>>>().toEqualTypeOf<string>();
    expectTypeOf<z.input<ReturnType<typeof zodCanonicalRutSchema>>>().toEqualTypeOf<string>();
  });

  it("infers the output of each schema", () => {
    expectTypeOf<z.output<ReturnType<typeof zodRutSchema>>>().toEqualTypeOf<string>();
    expectTypeOf<
      z.output<ReturnType<typeof zodCanonicalRutSchema>>
    >().toEqualTypeOf<CanonicalRut>();
  });

  it("types the Canonical RUT inside z.object", () => {
    const schema = z.object({ rut: zodCanonicalRutSchema() });
    expectTypeOf<z.output<typeof schema>>().toEqualTypeOf<{ rut: CanonicalRut }>();
  });
});

describe("Zod issue types", () => {
  it("narrows a Zod issue to one carrying the core issue code", () => {
    const issue = {} as z.core.$ZodIssue;
    if (isRutZodIssue(issue)) {
      expectTypeOf(issue.params.code).toEqualTypeOf<RutIssueCode>();
      expectTypeOf(issue.params.type).toEqualTypeOf<"rut">();
    }
  });
});

describe("Joi types", () => {
  it("types the validated value of rutSchema as a string", () => {
    const result = joiRutSchema().validate("");
    if (result.error === undefined) expectTypeOf(result.value).toEqualTypeOf<string>();
  });

  it("types the validated value of canonicalRutSchema as a Canonical RUT", () => {
    const result = joiCanonicalRutSchema().validate("");
    if (result.error === undefined) expectTypeOf(result.value).toEqualTypeOf<CanonicalRut>();
  });

  it("composes inside Joi.object", () => {
    expectTypeOf(joiCanonicalRutSchema()).toExtend<Joi.SchemaLike>();
  });
});

describe("generator and experimental types", () => {
  it("types a generated RUT as a Canonical RUT", () => {
    expectTypeOf(generateRut).returns.toEqualTypeOf<CanonicalRut>();
  });

  it("types the Inferred kind as its two holders", () => {
    expectTypeOf(inferRutKind).returns.toEqualTypeOf<"natural-person" | "legal-entity">();
  });
});
