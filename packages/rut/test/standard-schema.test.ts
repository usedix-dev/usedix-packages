import { describe, expect, it } from "vitest";
import { canonicalRutSchema, rutSchema } from "@usedix/rut/standard-schema";

describe("rutSchema", () => {
  it("declares itself as a Standard Schema v1 from @usedix/rut", () => {
    expect(rutSchema()["~standard"]).toMatchObject({ version: 1, vendor: "@usedix/rut" });
  });

  it.each(["12.345.678-5", " 12345678-5 ", "1000005k"])(
    "outputs a valid RUT %j exactly as given",
    (input) => {
      expect(rutSchema()["~standard"].validate(input)).toEqual({ value: input });
    },
  );

  it.each([
    [null, "invalid_type"],
    ["12..345.678-5", "invalid_format"],
    ["0-0", "invalid_body"],
    ["12345678-4", "invalid_verifier"],
  ])("fails %o with one issue whose code is %s", (input, code) => {
    expect(rutSchema()["~standard"].validate(input)).toEqual({
      issues: [{ code, message: expect.any(String) }],
    });
  });

  it("accepts repeated-digit Bodies by default", () => {
    expect(rutSchema()["~standard"].validate("11.111.111-1")).toEqual({ value: "11.111.111-1" });
  });

  it("fails repeated-digit Bodies with repeated_digits when asked", () => {
    const schema = rutSchema({ rejectRepeatedDigits: true });
    expect(schema["~standard"].validate("11.111.111-1")).toMatchObject({
      issues: [{ code: "repeated_digits" }],
    });
  });

  it("uses a custom message for every failure", () => {
    const schema = rutSchema({ message: "RUT inválido" });
    expect(schema["~standard"].validate("12345678-4")).toEqual({
      issues: [{ code: "invalid_verifier", message: "RUT inválido" }],
    });
  });

  it.each(["98765432-1", "private-identifier-98765432", "22.222.222-2"])(
    "never includes the submitted value %s in the issues",
    (input) => {
      const result = rutSchema({ rejectRepeatedDigits: true })["~standard"].validate(input);
      expect(JSON.stringify(result)).not.toMatch(/\d{4,}/);
    },
  );
});

describe("canonicalRutSchema", () => {
  it("declares itself as a Standard Schema v1 from @usedix/rut", () => {
    expect(canonicalRutSchema()["~standard"]).toMatchObject({ version: 1, vendor: "@usedix/rut" });
  });

  it.each([
    ["12.345.678-5", "123456785"],
    [" 1.000.005-k ", "1000005K"],
    ["01.000.013-0", "10000130"],
  ])("outputs %j as the Canonical RUT %s", (input, canonical) => {
    expect(canonicalRutSchema()["~standard"].validate(input)).toEqual({ value: canonical });
  });

  it.each([
    [123456785, "invalid_type"],
    ["12 345 678-5", "invalid_format"],
    ["12345678-K", "invalid_verifier"],
  ])("fails %o with one issue whose code is %s", (input, code) => {
    expect(canonicalRutSchema()["~standard"].validate(input)).toEqual({
      issues: [{ code, message: expect.any(String) }],
    });
  });

  it("honours rejectRepeatedDigits and a custom message together", () => {
    const schema = canonicalRutSchema({ rejectRepeatedDigits: true, message: "RUT no permitido" });
    expect(schema["~standard"].validate("111111111")).toEqual({
      issues: [{ code: "repeated_digits", message: "RUT no permitido" }],
    });
  });
});
