import type { StandardSchemaV1 } from "@standard-schema/spec";
import * as v from "valibot";
import { describe, expectTypeOf, it } from "vitest";
import * as z from "zod";
import {
  definePublicIds,
  type ParsePublicIdFailure,
  type ParsePublicIdResult,
  type ParsedPublicId,
  type PublicId,
  type PublicIdIssueCode,
  type PublicIds,
  type ResourceType,
} from "@usedix/public-id";
import { publicIdSchema } from "@usedix/public-id/standard-schema";
import { publicIdSchema as valibotPublicIdSchema } from "@usedix/public-id/valibot";
import { isPublicIdZodIssue, publicIdSchema as zodPublicIdSchema } from "@usedix/public-id/zod";

const publicIds = definePublicIds({ user: "usr", workspace: "wsp" });
type Registry = typeof publicIds;
type UserId = `usr_${string}`;
type AnyId = `usr_${string}` | `wsp_${string}`;

describe("core types", () => {
  it("keeps the literal Resource types and Prefixes without `as const`", () => {
    expectTypeOf<Registry>().toEqualTypeOf<
      PublicIds<{ readonly user: "usr"; readonly workspace: "wsp" }>
    >();
    expectTypeOf(publicIds.types).toEqualTypeOf<readonly ("user" | "workspace")[]>();
    expectTypeOf<ResourceType<Registry>>().toEqualTypeOf<"user" | "workspace">();
  });

  it("derives Public ID types as template literals", () => {
    expectTypeOf<PublicId<Registry, "user">>().toEqualTypeOf<UserId>();
    expectTypeOf<PublicId<Registry>>().toEqualTypeOf<AnyId>();
    // @ts-expect-error -- "order" is not a registered Resource type
    type _Unregistered = PublicId<Registry, "order">;
  });

  it("types what generate returns", () => {
    expectTypeOf(publicIds.generate("user")).toEqualTypeOf<UserId>();
  });

  it("rejects unregistered Resource types", () => {
    // Never called: only the types matter.
    const _calls = (): void => {
      // @ts-expect-error -- not registered
      publicIds.generate("order");
      // @ts-expect-error -- not registered
      publicIds.is("", "order");
      // @ts-expect-error -- not registered
      publicIds.parse("", "order");
      // @ts-expect-error -- not registered
      publicIdSchema(publicIds, "order");
    };
  });

  it("narrows with is", () => {
    const value = "" as unknown;
    if (publicIds.is(value, "user")) expectTypeOf(value).toEqualTypeOf<UserId>();
    if (publicIds.is(value)) expectTypeOf(value).toEqualTypeOf<AnyId>();
  });

  it("narrows a parse result, then the ID by its Resource type", () => {
    const result = publicIds.parse("");
    expectTypeOf(result).toEqualTypeOf<ParsePublicIdResult<Registry>>();
    if (!result.success) {
      expectTypeOf(result).toEqualTypeOf<ParsePublicIdFailure>();
      expectTypeOf(result.issue.code).toEqualTypeOf<PublicIdIssueCode>();
      return;
    }
    expectTypeOf(result.value).toEqualTypeOf<ParsedPublicId<Registry>>();
    if (result.value.type === "user") expectTypeOf(result.value.id).toEqualTypeOf<UserId>();
  });

  it("types a parse of one Resource type", () => {
    const result = publicIds.parse("", "user");
    if (result.success) {
      expectTypeOf(result.value.id).toEqualTypeOf<UserId>();
      expectTypeOf(result.value.type).toEqualTypeOf<"user">();
    }
  });
});

describe("schema types", () => {
  it("infers a Standard Schema's input and output", () => {
    const one = publicIdSchema(publicIds, "user", { message: "" });
    const any = publicIdSchema(publicIds, { message: "" });
    expectTypeOf(one).toExtend<StandardSchemaV1<string, UserId>>();
    expectTypeOf<StandardSchemaV1.InferInput<typeof one>>().toEqualTypeOf<string>();
    expectTypeOf<StandardSchemaV1.InferOutput<typeof one>>().toEqualTypeOf<UserId>();
    expectTypeOf<StandardSchemaV1.InferOutput<typeof any>>().toEqualTypeOf<AnyId>();
  });

  it("infers a Valibot schema's input, output and issue", () => {
    const schema = v.object({
      one: valibotPublicIdSchema(publicIds, "user"),
      any: valibotPublicIdSchema(publicIds),
    });
    expectTypeOf<v.InferInput<typeof schema>>().toEqualTypeOf<{ one: string; any: string }>();
    expectTypeOf<v.InferOutput<typeof schema>>().toEqualTypeOf<{ one: UserId; any: AnyId }>();
    expectTypeOf<
      v.InferIssue<(typeof schema)["entries"]["one"]>["code"]
    >().toEqualTypeOf<PublicIdIssueCode>();
  });

  it("infers a Zod schema's input and output", () => {
    const schema = z.object({
      one: zodPublicIdSchema(publicIds, "user"),
      any: zodPublicIdSchema(publicIds),
    });
    expectTypeOf<z.input<typeof schema>>().toEqualTypeOf<{ one: string; any: string }>();
    expectTypeOf<z.output<typeof schema>>().toEqualTypeOf<{ one: UserId; any: AnyId }>();
  });

  it("narrows a Zod issue to one carrying the core issue code", () => {
    const issue = {} as z.core.$ZodIssue;
    if (isPublicIdZodIssue(issue)) {
      expectTypeOf(issue.params.code).toEqualTypeOf<PublicIdIssueCode>();
    }
  });
});
