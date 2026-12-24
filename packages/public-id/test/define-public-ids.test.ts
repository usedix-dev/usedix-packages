import { describe, expect, it } from "vitest";
import { definePublicIds } from "@usedix/public-id";

// The message `definePublicIds` throws for `prefixes`, or "" if it accepts them.
function rejection(prefixes: Record<string, string>): string {
  try {
    definePublicIds(prefixes);
    return "";
  } catch (error) {
    expect(error).toBeInstanceOf(RangeError);
    return (error as RangeError).message;
  }
}

describe("definePublicIds", () => {
  it("lists the Resource types and Prefixes it was given", () => {
    const publicIds = definePublicIds({ user: "usr", workspace: "wsp" });
    expect(publicIds.types).toEqual(["user", "workspace"]);
    expect(publicIds.prefixes).toEqual({ user: "usr", workspace: "wsp" });
  });

  it.each(["u", "usr", "s3", "abcdefgh"])("accepts the Prefix %j", (prefix) => {
    expect(rejection({ resource: prefix })).toBe("");
  });

  it.each(["", "abcdefghi", "USR", "3s", "us_r", "us-r", " usr", "usr ", "usr\n", "ñu"])(
    "rejects the Prefix %j",
    (prefix) => {
      expect(rejection({ resource: prefix })).toContain('"resource"');
    },
  );

  it("rejects a Prefix that is not a string", () => {
    expect(rejection({ resource: 1 as unknown as string })).toContain('"resource"');
  });

  it("rejects a Prefix shared by several Resource types, naming all of them", () => {
    const message = rejection({ order: "ord", user: "usr", organization: "ord", ordinal: "ord" });
    expect(message).toContain('"ord"');
    expect(message).toContain('"order", "organization", "ordinal"');
    expect(message).not.toContain('"user"');
  });

  it("lists every problem in one message", () => {
    const message = rejection({ user: "USR", team: "", order: "ord", organization: "ord" });
    const missing = ['"user"', '"team"', '"order"', '"organization"'].filter(
      (type) => !message.includes(type),
    );
    expect(missing).toEqual([]);
  });

  it("is unaffected by later changes to the object it was given", () => {
    const prefixes: Record<string, string> = { user: "usr" };
    const publicIds = definePublicIds(prefixes);
    prefixes["user"] = "changed";
    expect(publicIds.prefixes).toEqual({ user: "usr" });
    expect(publicIds.generate("user")).toMatch(/^usr_/);
  });

  it("exposes frozen types and prefixes", () => {
    const publicIds = definePublicIds({ user: "usr" });
    expect([Object.isFrozen(publicIds.types), Object.isFrozen(publicIds.prefixes)]).toEqual([
      true,
      true,
    ]);
  });

  it("supports Resource types named like object built-ins", () => {
    const publicIds = definePublicIds({
      constructor: "con",
      toString: "str",
      ["__proto__"]: "pro",
    });
    expect(publicIds.types).toEqual(["constructor", "toString", "__proto__"]);
    for (const [type, prefix] of [
      ["constructor", "con"],
      ["toString", "str"],
      ["__proto__", "pro"],
    ] as const) {
      const id = publicIds.generate(type);
      expect(id.startsWith(`${prefix}_`)).toBe(true);
      expect(publicIds.parse(id)).toEqual({ success: true, value: { id, type } });
      expect(publicIds.is(id, type)).toBe(true);
    }
  });

  it("does not take object built-ins for registered Resource types or Prefixes", () => {
    const publicIds = definePublicIds({ user: "usr" });
    expect(() => publicIds.generate("constructor" as "user")).toThrow(RangeError);
    expect(publicIds.parse("valueof_2Vh8kQm4TzXa")).toMatchObject({
      issue: { code: "unexpected_prefix" },
    });
  });
});
