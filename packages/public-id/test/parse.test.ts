import { describe, expect, it } from "vitest";
import { definePublicIds } from "@usedix/public-id";

const publicIds = definePublicIds({ user: "usr", workspace: "wsp" });
const USER_ID = "usr_2Vh8kQm4TzXa";
const WORKSPACE_ID = "wsp_2Vh8kQm4TzXa";

const MALFORMED = [
  "",
  "usr",
  "usr_",
  "2Vh8kQm4TzXa",
  "_2Vh8kQm4TzXa",
  "usr-2Vh8kQm4TzXa",
  "usr__2Vh8kQm4TzXa",
  "usr_2Vh8kQm4TzX", // 11 characters
  "usr_2Vh8kQm4TzXab", // 13 characters
  "usr_0Vh8kQm4TzXa", // the four characters left out of the alphabet: 0, I, O, l
  "usr_IVh8kQm4TzXa",
  "usr_OVh8kQm4TzXa",
  "usr_lVh8kQm4TzXa",
  "usr_2Vh8kQm4TzX-",
  "USR_2Vh8kQm4TzXa",
  "3sr_2Vh8kQm4TzXa",
  "abcdefghi_2Vh8kQm4TzXa",
  " usr_2Vh8kQm4TzXa",
  "usr_2Vh8kQm4TzXa ",
  "usr_2Vh8kQm4TzXa\n",
  "x\nusr_2Vh8kQm4TzXa",
];
const NOT_STRINGS = [undefined, null, 1, {}, [USER_ID], new String(USER_ID)];

describe("parse", () => {
  it("returns the ID and its Resource type", () => {
    expect(publicIds.parse(USER_ID)).toEqual({
      success: true,
      value: { id: USER_ID, type: "user" },
    });
    expect(publicIds.parse(WORKSPACE_ID)).toEqual({
      success: true,
      value: { id: WORKSPACE_ID, type: "workspace" },
    });
  });

  it("accepts an ID of the requested Resource type", () => {
    expect(publicIds.parse(USER_ID, "user")).toEqual({
      success: true,
      value: { id: USER_ID, type: "user" },
    });
  });

  it.each(NOT_STRINGS)("fails the non-string %o with invalid_type", (input) => {
    expect(publicIds.parse(input)).toEqual({
      success: false,
      issue: { code: "invalid_type", message: "Invalid public ID: expected a string." },
    });
    expect(publicIds.parse(input, "user")).toMatchObject({ issue: { code: "invalid_type" } });
  });

  it.each(MALFORMED)("fails %j with invalid_format", (input) => {
    expect(publicIds.parse(input)).toEqual({
      success: false,
      issue: { code: "invalid_format", message: "Invalid public ID: unrecognized format." },
    });
    expect(publicIds.parse(input, "user")).toMatchObject({ issue: { code: "invalid_format" } });
  });

  it("fails a Prefix that is not registered with unexpected_prefix", () => {
    const expected = {
      success: false,
      issue: { code: "unexpected_prefix", message: "Invalid public ID: unexpected prefix." },
    };
    expect(publicIds.parse("ord_2Vh8kQm4TzXa")).toEqual(expected);
    expect(publicIds.parse("ord_2Vh8kQm4TzXa", "user")).toEqual(expected);
  });

  it("fails an ID of another Resource type with unexpected_prefix", () => {
    expect(publicIds.parse(WORKSPACE_ID, "user")).toMatchObject({
      success: false,
      issue: { code: "unexpected_prefix" },
    });
  });

  it("never includes the submitted value in the issue", () => {
    const secret = "2Vh8kQm4TzXa";
    const results = [`ord_${secret}`, `wsp_${secret}`, `usr_${secret}!`].map((input) =>
      publicIds.parse(input, "user"),
    );
    expect(results.map((result) => result.success)).toEqual([false, false, false]);
    expect(JSON.stringify(results)).not.toMatch(/2Vh8kQm4TzXa|ord|wsp|usr/);
  });

  it("throws on a Resource type that is not registered, whatever the input", () => {
    // An explicit undefined must not silently widen the check to every Resource type.
    for (const type of ["order", "toString", undefined]) {
      expect(() => publicIds.parse(USER_ID, type as "user")).toThrow(RangeError);
      expect(() => publicIds.parse(null, type as "user")).toThrow(RangeError);
    }
  });
});

describe("is", () => {
  it("accepts an ID of any registered Resource type", () => {
    expect([USER_ID, WORKSPACE_ID].map((id) => publicIds.is(id))).toEqual([true, true]);
  });

  it("accepts only IDs of the requested Resource type", () => {
    expect([USER_ID, WORKSPACE_ID].map((id) => publicIds.is(id, "user"))).toEqual([true, false]);
  });

  it("rejects everything parse rejects", () => {
    const invalid = [...NOT_STRINGS, ...MALFORMED, "ord_2Vh8kQm4TzXa"];
    expect(invalid.filter((input) => publicIds.is(input))).toEqual([]);
    expect(invalid.filter((input) => publicIds.is(input, "user"))).toEqual([]);
  });

  it("throws on a Resource type that is not registered", () => {
    expect(() => publicIds.is(USER_ID, "order" as "user")).toThrow(RangeError);
    expect(() => publicIds.is(USER_ID, undefined as unknown as "user")).toThrow(RangeError);
  });
});
