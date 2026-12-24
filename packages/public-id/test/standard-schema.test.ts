import { describe, expect, it } from "vitest";
import { definePublicIds } from "@usedix/public-id";
import { publicIdSchema } from "@usedix/public-id/standard-schema";

const publicIds = definePublicIds({ user: "usr", workspace: "wsp" });
const USER_ID = "usr_2Vh8kQm4TzXa";
const WORKSPACE_ID = "wsp_2Vh8kQm4TzXa";

describe("publicIdSchema (Standard Schema)", () => {
  it("declares itself as a Standard Schema v1 from @usedix/public-id", () => {
    expect(publicIdSchema(publicIds)["~standard"]).toMatchObject({
      version: 1,
      vendor: "@usedix/public-id",
    });
  });

  it("accepts any registered Resource type when none is given", () => {
    const { validate } = publicIdSchema(publicIds)["~standard"];
    expect([USER_ID, WORKSPACE_ID].map((id) => validate(id))).toEqual([
      { value: USER_ID },
      { value: WORKSPACE_ID },
    ]);
  });

  it.each([
    [null, "invalid_type"],
    ["usr_short", "invalid_format"],
    ["ord_2Vh8kQm4TzXa", "unexpected_prefix"],
    [WORKSPACE_ID, "unexpected_prefix"],
  ])("fails %o with one issue whose code is %s", (input, code) => {
    expect(publicIdSchema(publicIds, "user")["~standard"].validate(input)).toEqual({
      issues: [{ code, message: expect.stringMatching(/^Invalid public ID/) }],
    });
  });

  it("uses a custom message, with or without a Resource type", () => {
    const options = { message: "ID inválido" };
    const expected = { issues: [{ code: "invalid_format", message: "ID inválido" }] };
    expect(publicIdSchema(publicIds, "user", options)["~standard"].validate("x")).toEqual(expected);
    expect(publicIdSchema(publicIds, options)["~standard"].validate("x")).toEqual(expected);
  });

  it("never includes the submitted value in the issues", () => {
    const result = publicIdSchema(publicIds, "user")["~standard"].validate(WORKSPACE_ID);
    expect(JSON.stringify(result)).not.toMatch(/2Vh8|wsp/);
  });

  it("throws while creating the schema on a Resource type that is not registered", () => {
    for (const type of ["order", "constructor", undefined, null]) {
      expect(() => publicIdSchema(publicIds, type as "user")).toThrow(RangeError);
    }
  });

  it("accepts a Resource type named like an object built-in", () => {
    const schema = publicIdSchema(definePublicIds({ constructor: "con" }), "constructor");
    expect(schema["~standard"].validate("con_2Vh8kQm4TzXa")).toEqual({
      value: "con_2Vh8kQm4TzXa",
    });
  });
});
