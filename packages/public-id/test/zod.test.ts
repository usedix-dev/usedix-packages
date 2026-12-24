import { describe, expect, it, vi } from "vitest";
import * as z from "zod";
import { definePublicIds } from "@usedix/public-id";
import { isPublicIdZodIssue, publicIdSchema } from "@usedix/public-id/zod";

const publicIds = definePublicIds({ user: "usr", workspace: "wsp" });
const USER_ID = "usr_2Vh8kQm4TzXa";
const WORKSPACE_ID = "wsp_2Vh8kQm4TzXa";

describe("publicIdSchema (Zod)", () => {
  it("accepts any registered Resource type when none is given", () => {
    const schema = z.array(publicIdSchema(publicIds));
    expect(schema.parse([USER_ID, WORKSPACE_ID])).toEqual([USER_ID, WORKSPACE_ID]);
  });

  it.each([
    [null, "invalid_type"],
    ["usr_short", "invalid_format"],
    ["ord_2Vh8kQm4TzXa", "unexpected_prefix"],
    [WORKSPACE_ID, "unexpected_prefix"],
  ])("fails %o with one custom issue carrying the code %s", (input, code) => {
    expect(publicIdSchema(publicIds, "user").safeParse(input).error?.issues).toEqual([
      expect.objectContaining({
        code: "custom",
        params: { type: "public_id", code },
        message: expect.stringMatching(/^Invalid public ID/),
      }),
    ]);
  });

  it("uses a custom message, with or without a Resource type", () => {
    const options = { message: "ID inválido" };
    const messages = [
      publicIdSchema(publicIds, "user", options),
      publicIdSchema(publicIds, options),
    ].map((schema) => schema.safeParse("x").error?.issues[0]?.message);
    expect(messages).toEqual(["ID inválido", "ID inválido"]);
  });

  it("builds the message from the core code when given a function", () => {
    const schema = publicIdSchema(publicIds, "user", { message: ({ code }) => `id.${code}` });
    expect(schema.safeParse(WORKSPACE_ID).error?.issues[0]?.message).toBe("id.unexpected_prefix");
  });

  it("reports the path and code inside z.object, never the value, even with reportInput", () => {
    const result = z
      .object({ id: publicIdSchema(publicIds, "user") })
      .safeParse({ id: WORKSPACE_ID }, { reportInput: true });
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        path: ["id"],
        params: { type: "public_id", code: "unexpected_prefix" },
      }),
    ]);
    expect(JSON.stringify(result.error?.issues)).not.toMatch(/2Vh8|wsp/);
  });

  it("is required inside z.object unless made optional", () => {
    const id = publicIdSchema(publicIds, "user");
    expect(z.object({ id }).safeParse({}).error?.issues).toEqual([
      expect.objectContaining({
        path: ["id"],
        params: { type: "public_id", code: "invalid_type" },
      }),
    ]);
    expect(z.object({ id: id.optional() }).parse({})).toEqual({});
  });

  it("never hands an invalid value to a following .refine()", () => {
    const refine = vi.fn(() => true);
    const schema = publicIdSchema(publicIds, "user").refine(refine);
    expect(schema.safeParse(WORKSPACE_ID).success).toBe(false);
    expect(refine).not.toHaveBeenCalled();
    expect(schema.parse(USER_ID)).toBe(USER_ID);
    expect(refine).toHaveBeenCalledOnce();
  });

  it("parses asynchronously and encodes too", async () => {
    const schema = publicIdSchema(publicIds, "user");
    await expect(schema.parseAsync(USER_ID)).resolves.toBe(USER_ID);
    expect(z.encode(schema, USER_ID)).toBe(USER_ID);
  });

  it("throws while creating the schema on a Resource type that is not registered", () => {
    expect(() => publicIdSchema(publicIds, "order" as "user")).toThrow(RangeError);
  });
});

describe("isPublicIdZodIssue", () => {
  it("recognises the issues of a Public ID schema", () => {
    const issue = publicIdSchema(publicIds).safeParse("x").error!.issues[0]!;
    expect(isPublicIdZodIssue(issue) && issue.params.code).toBe("invalid_format");
  });

  it("rejects Zod's own issues and other custom issues, even with the same code", () => {
    const custom = z.string().refine(() => false, { params: { code: "invalid_format" } });
    const issues = [
      ...custom.safeParse("x").error!.issues,
      ...z.string().safeParse(1).error!.issues,
    ];
    expect(issues).toHaveLength(2);
    expect(issues.filter(isPublicIdZodIssue)).toEqual([]);
  });
});
