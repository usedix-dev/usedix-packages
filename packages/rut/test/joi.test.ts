import Joi from "joi";
import { describe, expect, it } from "vitest";
import { canonicalRutSchema, rutSchema } from "@usedix/rut/joi";

describe("rutSchema (Joi)", () => {
  it.each(["12.345.678-5", " 12345678-5 ", "1000005k"])(
    "leaves a valid RUT %j unchanged",
    (input) => {
      expect(rutSchema().validate(input)).toEqual({ value: input });
    },
  );

  it.each([
    [null, "invalid_type"],
    [123456785, "invalid_type"],
    ["12..345.678-5", "invalid_format"],
    ["0-0", "invalid_body"],
    ["12345678-4", "invalid_verifier"],
  ])("fails %o with one rut.%s error carrying the code", (input, code) => {
    const { error } = rutSchema().validate(input);
    expect(error?.details).toEqual([
      expect.objectContaining({ type: `rut.${code}`, context: expect.objectContaining({ code }) }),
    ]);
  });

  it("accepts repeated-digit Bodies by default", () => {
    expect(rutSchema().validate("11.111.111-1").error).toBeUndefined();
  });

  it("fails repeated-digit Bodies with rut.repeated_digits when asked", () => {
    const { error } = rutSchema({ rejectRepeatedDigits: true }).validate("11.111.111-1");
    expect(error?.details[0]?.type).toBe("rut.repeated_digits");
  });

  it("labels its default message like any Joi error", () => {
    const { error } = Joi.object({ rut: rutSchema() }).validate({ rut: "12345678-4" });
    expect(error?.message).toBe('"rut" has a verifier digit that does not match');
  });

  it("uses a custom message for every failure", () => {
    const { error } = rutSchema({ message: "RUT inválido" }).validate("12345678-4");
    expect(error?.message).toBe("RUT inválido");
  });

  it("lets Joi's own messages override a single code", () => {
    const schema = rutSchema().messages({
      "rut.invalid_verifier": "Dígito verificador incorrecto",
    });
    expect(schema.validate("12345678-4").error?.message).toBe("Dígito verificador incorrecto");
  });

  it.each(["98765432-1", "private-identifier-98765432", "22.222.222-2"])(
    "never includes the submitted value %s in the error details",
    (input) => {
      const { error } = rutSchema({ rejectRepeatedDigits: true }).validate(input);
      expect(error).toBeDefined();
      expect(JSON.stringify(error?.details)).not.toMatch(/\d{4,}/);
    },
  );

  it("keeps the submitted value out of the details inside Joi.object", () => {
    const { error } = Joi.object({ rut: rutSchema() }).validate({ rut: "98765432-1" });
    expect(JSON.stringify(error?.details)).not.toMatch(/\d{4,}/);
  });

  it("reports the field path inside Joi.object", () => {
    const { error } = Joi.object({ rut: rutSchema() }).validate({ rut: "12345678-4" });
    expect(error?.details[0]?.path).toEqual(["rut"]);
  });

  it("is optional unless marked required, like any Joi schema", () => {
    const schema = Joi.object({ rut: rutSchema().required() });
    expect(schema.validate({}).error?.details[0]?.type).toBe("any.required");
  });
});

describe("canonicalRutSchema (Joi)", () => {
  it.each([
    ["12.345.678-5", "123456785"],
    [" 1.000.005-k ", "1000005K"],
    ["01.000.013-0", "10000130"],
  ])("converts %j to the Canonical RUT %s", (input, canonical) => {
    expect(canonicalRutSchema().validate(input)).toEqual({ value: canonical });
  });

  it("converts inside Joi.object", () => {
    const schema = Joi.object({ rut: canonicalRutSchema() });
    expect(schema.validate({ rut: "12.345.678-5" })).toEqual({ value: { rut: "123456785" } });
  });

  it.each([{ convert: false }, { presence: "required" as const }])(
    "still outputs the Canonical RUT with the preferences %o",
    (prefs) => {
      expect(canonicalRutSchema().validate(" 1.000.005-k ", prefs)).toEqual({ value: "1000005K" });
    },
  );

  it("honours rejectRepeatedDigits and a custom message together", () => {
    const schema = canonicalRutSchema({ rejectRepeatedDigits: true, message: "RUT no permitido" });
    expect(schema.validate("111111111").error?.details).toEqual([
      expect.objectContaining({ type: "rut.repeated_digits", message: "RUT no permitido" }),
    ]);
  });

  it("keeps the configured minimum Body when cloned with required", () => {
    const schema = canonicalRutSchema({ minBody: 1_000_000 }).required();

    expect(schema.validate("1-9").error?.details[0]).toMatchObject({
      type: "rut.invalid_body",
      context: { code: "invalid_body" },
    });
    expect(schema.validate("1.000.000-9")).toEqual({ value: "10000009" });
  });

  it("validates asynchronously too", async () => {
    await expect(canonicalRutSchema().validateAsync("12.345.678-5")).resolves.toBe("123456785");
  });
});
