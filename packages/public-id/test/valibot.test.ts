import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { definePublicIds } from "@usedix/public-id";
import { publicIdSchema } from "@usedix/public-id/valibot";

const publicIds = definePublicIds({ user: "usr", workspace: "wsp" });
const USER_ID = "usr_2Vh8kQm4TzXa";
const WORKSPACE_ID = "wsp_2Vh8kQm4TzXa";

describe("publicIdSchema (Valibot)", () => {
  it("accepts any registered Resource type when none is given", () => {
    const schema = v.array(publicIdSchema(publicIds));
    expect(v.parse(schema, [USER_ID, WORKSPACE_ID])).toEqual([USER_ID, WORKSPACE_ID]);
  });

  it.each([
    [null, "invalid_type"],
    ["usr_short", "invalid_format"],
    ["ord_2Vh8kQm4TzXa", "unexpected_prefix"],
    [WORKSPACE_ID, "unexpected_prefix"],
  ])("fails %o with one public_id issue whose code is %s", (input, code) => {
    expect(v.safeParse(publicIdSchema(publicIds, "user"), input).issues).toEqual([
      expect.objectContaining({
        kind: "schema",
        type: "public_id",
        expected: "Public ID",
        code,
        message: expect.stringMatching(/^Invalid public ID/),
      }),
    ]);
  });

  it("uses a custom message, with or without a Resource type", () => {
    const options = { message: "ID inválido" };
    const messages = [
      publicIdSchema(publicIds, "user", options),
      publicIdSchema(publicIds, options),
    ].map((schema) => v.safeParse(schema, "x").issues?.[0]?.message);
    expect(messages).toEqual(["ID inválido", "ID inválido"]);
  });

  it("builds the message from the issue when given a function", () => {
    const schema = publicIdSchema(publicIds, "user", { message: (issue) => `id.${issue.code}` });
    expect(v.safeParse(schema, WORKSPACE_ID).issues?.[0]?.message).toBe("id.unexpected_prefix");
  });

  it("uses the parse config's message only when the schema has none", () => {
    const config = { message: "From the config" };
    const own = publicIdSchema(publicIds, { message: "Own" });
    expect(v.safeParse(publicIdSchema(publicIds), "x", config).issues?.[0]?.message).toBe(
      "From the config",
    );
    expect(v.safeParse(own, "x", config).issues?.[0]?.message).toBe("Own");
  });

  it("reports the field path and code inside v.object, with no value in its own fields", () => {
    const schema = v.object({ id: publicIdSchema(publicIds, "user") });
    const issue = v.safeParse(schema, { id: WORKSPACE_ID }).issues![0];
    expect(v.getDotPath(issue)).toBe("id");
    // The path item with the submitted value is Valibot's own.
    const { path: _path, ...ownFields } = issue;
    expect(ownFields).toMatchObject({ code: "unexpected_prefix" });
    expect(JSON.stringify(ownFields)).not.toMatch(/2Vh8|wsp/);
  });

  it("composes in v.pipe and v.optional", () => {
    const piped = v.pipe(publicIdSchema(publicIds, "user"), v.endsWith("Xa"));
    expect(v.parse(piped, USER_ID)).toBe(USER_ID);
    expect(v.parse(v.optional(publicIdSchema(publicIds)), undefined)).toBeUndefined();
  });

  it("works through its Standard Schema interface", () => {
    const standard = publicIdSchema(publicIds, "user")["~standard"];
    expect(standard.validate(USER_ID)).toEqual({ value: USER_ID });
    expect(standard.validate(WORKSPACE_ID)).toEqual({
      issues: [{ code: "unexpected_prefix", message: expect.any(String) }],
    });
  });

  it("throws while creating the schema on a Resource type that is not registered", () => {
    expect(() => publicIdSchema(publicIds, "order" as "user")).toThrow(RangeError);
  });
});
