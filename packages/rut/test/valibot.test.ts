import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { canonicalRutSchema, rutSchema } from "@usedix/rut/valibot";

describe("rutSchema (Valibot)", () => {
  it.each(["12.345.678-5", " 12345678-5 ", "1000005k"])(
    "outputs a valid RUT %j exactly as given",
    (input) => {
      expect(v.parse(rutSchema(), input)).toBe(input);
    },
  );

  it.each([
    [null, "invalid_type"],
    ["12..345.678-5", "invalid_format"],
    ["0-0", "invalid_body"],
    ["12345678-4", "invalid_verifier"],
  ])("fails %o with one rut issue whose code is %s", (input, code) => {
    const result = v.safeParse(rutSchema(), input);
    expect(result.issues).toEqual([
      expect.objectContaining({ kind: "schema", type: "rut", expected: "RUT", code }),
    ]);
  });

  it("accepts repeated-digit Bodies by default", () => {
    expect(v.parse(rutSchema(), "11.111.111-1")).toBe("11.111.111-1");
  });

  it("fails repeated-digit Bodies with repeated_digits when asked", () => {
    const result = v.safeParse(rutSchema({ rejectRepeatedDigits: true }), "11.111.111-1");
    expect(result.issues).toEqual([expect.objectContaining({ code: "repeated_digits" })]);
  });

  it("uses a custom message for every failure", () => {
    const result = v.safeParse(rutSchema({ message: "RUT inválido" }), "12345678-4");
    expect(result.issues).toEqual([
      expect.objectContaining({ code: "invalid_verifier", message: "RUT inválido" }),
    ]);
  });

  it("builds the message from the issue when given a function", () => {
    const schema = rutSchema({ message: (issue) => `rut.${issue.code}` });
    expect(v.safeParse(schema, "12345678-4").issues?.[0]?.message).toBe("rut.invalid_verifier");
  });

  it("uses the message from the parse config when the schema has none", () => {
    const result = v.safeParse(rutSchema(), "12345678-4", { message: "Desde la config" });
    expect(result.issues?.[0]?.message).toBe("Desde la config");
  });

  it("prefers its own message over the parse config", () => {
    const result = v.safeParse(rutSchema({ message: "Propio" }), "12345678-4", {
      message: "Desde la config",
    });
    expect(result.issues?.[0]?.message).toBe("Propio");
  });

  it("uses the core message by default", () => {
    const result = v.safeParse(rutSchema(), "12345678-4");
    expect(result.issues?.[0]?.message).toBe("Invalid RUT: the verifier digit does not match.");
  });

  it.each(["98765432-1", "private-identifier-98765432", "22.222.222-2"])(
    "never includes the submitted value %s in the issue",
    (input) => {
      const result = v.safeParse(rutSchema({ rejectRepeatedDigits: true }), input);
      expect(result.success).toBe(false);
      expect(JSON.stringify(result.issues)).not.toMatch(/\d{4,}/);
    },
  );

  it("outputs the RUT inside v.object", () => {
    const schema = v.object({ rut: rutSchema() });
    expect(v.parse(schema, { rut: "12.345.678-5" })).toEqual({ rut: "12.345.678-5" });
  });

  it("reports the field path and code inside v.object", () => {
    const result = v.safeParse(v.object({ rut: rutSchema() }), { rut: "12345678-4" });
    const issue = result.issues![0]!;
    expect(v.getDotPath(issue)).toBe("rut");
    expect(issue).toMatchObject({ code: "invalid_verifier" });
  });

  it("keeps the submitted value out of its own issue fields inside v.object", () => {
    // Valibot's v.object adds a path item holding the object and the field value: that part
    // is Valibot's, so consumers must not log `path`. Everything the RUT schema sets is clean.
    const result = v.safeParse(v.object({ rut: rutSchema() }), { rut: "98765432-1" });
    const { path: _path, ...ownFields } = result.issues![0]!;
    expect(JSON.stringify(ownFields)).not.toMatch(/\d{4,}/);
  });
});

describe("canonicalRutSchema (Valibot)", () => {
  it.each([
    ["12.345.678-5", "123456785"],
    [" 1.000.005-k ", "1000005K"],
    ["01.000.013-0", "10000130"],
  ])("outputs %j as the Canonical RUT %s", (input, canonical) => {
    expect(v.parse(canonicalRutSchema(), input)).toBe(canonical);
  });

  it.each([
    [123456785, "invalid_type"],
    ["12 345 678-5", "invalid_format"],
    ["12345678-K", "invalid_verifier"],
  ])("fails %o with one rut issue whose code is %s", (input, code) => {
    const result = v.safeParse(canonicalRutSchema(), input);
    expect(result.issues).toEqual([expect.objectContaining({ type: "rut", code })]);
  });

  it("honours rejectRepeatedDigits and a custom message together", () => {
    const schema = canonicalRutSchema({ rejectRepeatedDigits: true, message: "RUT no permitido" });
    expect(v.safeParse(schema, "111111111").issues).toEqual([
      expect.objectContaining({ code: "repeated_digits", message: "RUT no permitido" }),
    ]);
  });

  it("enforces the minimum Body on a canonical RUT form field", () => {
    const schema = v.object({ rut: canonicalRutSchema({ minBody: 1_000_000 }) });

    for (const rut of ["1-9", "00000001-9", "999.999-K"]) {
      const result = v.safeParse(schema, { rut });
      expect(result.issues?.[0]).toMatchObject({ code: "invalid_body" });
    }

    expect(v.parse(schema, { rut: "01.000.000-9" })).toEqual({ rut: "10000009" });
  });

  it("rejects an invalid minimum Body while creating the schema", () => {
    expect(() => canonicalRutSchema({ minBody: 0 })).toThrow(RangeError);
  });

  it("outputs the Canonical RUT inside v.object", () => {
    const schema = v.object({ rut: canonicalRutSchema() });
    expect(v.parse(schema, { rut: "12.345.678-5" })).toEqual({ rut: "123456785" });
  });

  it("feeds the Canonical RUT to the rest of a v.pipe", () => {
    const schema = v.pipe(canonicalRutSchema(), v.length(8));
    expect(v.safeParse(schema, "12.345.678-5").issues?.[0]).toMatchObject({
      type: "length",
      received: "9",
    });
  });

  it("outputs the Canonical RUT through its Standard Schema interface", () => {
    const standard = canonicalRutSchema()["~standard"];
    expect(standard.validate("12.345.678-5")).toEqual({ value: "123456785" });
  });

  it("reports the code through its Standard Schema interface", () => {
    const standard = canonicalRutSchema()["~standard"];
    expect(standard.validate("12345678-4")).toEqual({
      issues: [{ code: "invalid_verifier", message: expect.any(String) }],
    });
  });
});
