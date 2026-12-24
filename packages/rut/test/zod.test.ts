import { describe, expect, it } from "vitest";
import * as z from "zod";
import { canonicalRutSchema, isRutZodIssue, rutSchema } from "@usedix/rut/zod";

describe("rutSchema (Zod)", () => {
  it.each(["12.345.678-5", " 12345678-5 ", "1000005k"])(
    "outputs a valid RUT %j exactly as given",
    (input) => {
      expect(rutSchema().parse(input)).toBe(input);
    },
  );

  it.each([
    [null, "invalid_type"],
    ["12..345.678-5", "invalid_format"],
    ["0-0", "invalid_body"],
    ["12345678-4", "invalid_verifier"],
  ])("fails %o with one custom issue carrying the code %s", (input, code) => {
    const result = rutSchema().safeParse(input);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ code: "custom", params: { type: "rut", code } }),
    ]);
  });

  it("accepts repeated-digit Bodies by default", () => {
    expect(rutSchema().parse("11.111.111-1")).toBe("11.111.111-1");
  });

  it("fails repeated-digit Bodies with repeated_digits when asked", () => {
    const result = rutSchema({ rejectRepeatedDigits: true }).safeParse("11.111.111-1");
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ params: { type: "rut", code: "repeated_digits" } }),
    ]);
  });

  it("uses the core message by default", () => {
    const result = rutSchema().safeParse("12345678-4");
    expect(result.error?.issues[0]?.message).toBe(
      "Invalid RUT: the verifier digit does not match.",
    );
  });

  it("uses a custom message for every failure", () => {
    const result = rutSchema({ message: "RUT inválido" }).safeParse("12345678-4");
    expect(result.error?.issues[0]?.message).toBe("RUT inválido");
  });

  it("builds the message from the core code when given a function", () => {
    const schema = rutSchema({ message: ({ code }) => `rut.${code}` });
    expect(schema.safeParse("12345678-4").error?.issues[0]?.message).toBe("rut.invalid_verifier");
  });

  it.each(["98765432-1", "private-identifier-98765432", "22.222.222-2"])(
    "never includes the submitted value %s in the issue, even with reportInput",
    (input) => {
      const result = rutSchema({ rejectRepeatedDigits: true }).safeParse(input, {
        reportInput: true,
      });
      expect(result.success).toBe(false);
      expect(JSON.stringify(result.error?.issues)).not.toMatch(/\d{4,}/);
    },
  );

  it("outputs the RUT inside z.object", () => {
    const schema = z.object({ rut: rutSchema() });
    expect(schema.parse({ rut: "12.345.678-5" })).toEqual({ rut: "12.345.678-5" });
  });

  it("keeps the submitted value out of the issue inside z.object, even with reportInput", () => {
    const result = z
      .object({ rut: rutSchema() })
      .safeParse({ rut: "98765432-1" }, { reportInput: true });
    expect(JSON.stringify(result.error?.issues)).not.toMatch(/\d{4,}/);
  });

  it("reports the field path and code inside z.object", () => {
    const result = z.object({ rut: rutSchema() }).safeParse({ rut: "12345678-4" });
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ["rut"], params: { type: "rut", code: "invalid_verifier" } }),
    ]);
  });
});

describe("isRutZodIssue", () => {
  it.each([
    [null, "invalid_type"],
    ["12..345.678-5", "invalid_format"],
    ["0-0", "invalid_body"],
    ["12345678-4", "invalid_verifier"],
    ["11.111.111-1", "repeated_digits"],
  ])("recognises the issue both RUT schemas raise for %o, with the code %s", (input, code) => {
    for (const createSchema of [rutSchema, canonicalRutSchema]) {
      const schema = createSchema({ rejectRepeatedDigits: true });
      const issue = schema.safeParse(input).error!.issues[0]!;
      expect(isRutZodIssue(issue) && issue.params.code).toBe(code);
    }
  });

  it("rejects other custom issues and Zod's own issues", () => {
    const custom = z.string().refine(() => false, { params: { code: "other" } });
    const issues = [
      ...custom.safeParse("x").error!.issues,
      ...z.string().safeParse(1).error!.issues,
    ];
    expect(issues.filter(isRutZodIssue)).toEqual([]);
  });

  it.each([{ code: "invalid_format" }, { type: "public_id", code: "invalid_format" }])(
    "rejects an issue of another schema that shares a code name: %o",
    (params) => {
      const other = z.string().refine(() => false, { params });
      expect(other.safeParse("x").error!.issues.filter(isRutZodIssue)).toEqual([]);
    },
  );
});

describe("canonicalRutSchema (Zod)", () => {
  it.each([
    ["12.345.678-5", "123456785"],
    [" 1.000.005-k ", "1000005K"],
    ["01.000.013-0", "10000130"],
  ])("outputs %j as the Canonical RUT %s", (input, canonical) => {
    expect(canonicalRutSchema().parse(input)).toBe(canonical);
  });

  it.each([
    [123456785, "invalid_type"],
    ["12 345 678-5", "invalid_format"],
    ["12345678-K", "invalid_verifier"],
  ])("fails %o with one custom issue carrying the code %s", (input, code) => {
    const result = canonicalRutSchema().safeParse(input);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ code: "custom", params: { type: "rut", code } }),
    ]);
  });

  it("honours rejectRepeatedDigits and a custom message together", () => {
    const schema = canonicalRutSchema({ rejectRepeatedDigits: true, message: "RUT no permitido" });
    expect(schema.safeParse("111111111").error?.issues).toEqual([
      expect.objectContaining({
        message: "RUT no permitido",
        params: { type: "rut", code: "repeated_digits" },
      }),
    ]);
  });

  it("outputs the Canonical RUT inside z.object", () => {
    const schema = z.object({ rut: canonicalRutSchema() });
    expect(schema.parse({ rut: "12.345.678-5" })).toEqual({ rut: "123456785" });
  });

  it("hands the Canonical RUT, not the raw input, to a following .refine()", () => {
    const schema = canonicalRutSchema().refine((rut) => rut === "1000005K");
    expect(schema.parse(" 1.000.005-k ")).toBe("1000005K");
  });

  it("parses asynchronously too", async () => {
    await expect(canonicalRutSchema().parseAsync("12.345.678-5")).resolves.toBe("123456785");
  });
});
