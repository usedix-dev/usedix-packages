import { afterEach, describe, expect, it, vi } from "vitest";
import { definePublicIds } from "@usedix/public-id";

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const publicIds = definePublicIds({ user: "usr", workspace: "wsp" });

// Makes the crypto source hand out `bytes` in order, repeating them forever.
function feedBytes(bytes: readonly number[]): void {
  let next = 0;
  vi.spyOn(globalThis.crypto, "getRandomValues").mockImplementation((array) => {
    const view = array as unknown as Uint8Array;
    for (let i = 0; i < view.length; i++) view[i] = bytes[next++ % bytes.length]!;
    return array;
  });
}

const randomPart = (id: string): string => id.slice(id.indexOf("_") + 1);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("generate", () => {
  it("returns the Prefix of the Resource type and a 12-character Random part", () => {
    expect(publicIds.generate("user")).toMatch(/^usr_[1-9A-HJ-NP-Za-km-z]{12}$/);
    expect(publicIds.generate("workspace")).toMatch(/^wsp_[1-9A-HJ-NP-Za-km-z]{12}$/);
  });

  it("returns IDs its own registry accepts, all different", () => {
    const ids = Array.from({ length: 2000 }, () => publicIds.generate("user"));
    expect(ids.filter((id) => !publicIds.is(id, "user"))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("maps bytes to the alphabet in order, wrapping every 58", () => {
    feedBytes([0, 57, 58, 115, 116, 173, 174, 231, 1, 2, 3, 4]);
    expect(randomPart(publicIds.generate("user"))).toBe("1z1z1z1z2345");
  });

  it("discards every byte from 232 to 255", () => {
    const discarded = Array.from({ length: 24 }, (_, i) => 232 + i);
    feedBytes([...discarded, 0, 1, 2, 3, 4, 5, ...discarded, 6, 7, 8, 9, 10, 11]);
    expect(randomPart(publicIds.generate("user"))).toBe("123456789ABC");
  });

  it("gives every character the same number of accepted byte values", () => {
    // One ID per byte value: that byte first, then eleven zeros, all within one draw.
    const counts = new Map<string, number>();
    for (let byte = 0; byte < 232; byte++) {
      feedBytes([byte, ...Array.from({ length: 63 }, () => 0)]);
      const first = randomPart(publicIds.generate("user"))[0]!;
      counts.set(first, (counts.get(first) ?? 0) + 1);
    }
    expect(Object.fromEntries(counts)).toEqual(
      Object.fromEntries(Array.from(ALPHABET, (character) => [character, 4])),
    );
  });

  it("throws on a Resource type that is not registered", () => {
    expect(() => publicIds.generate("order" as "user")).toThrow(RangeError);
    expect(() => publicIds.generate(undefined as unknown as "user")).toThrow(RangeError);
  });

  it("works detached from the registry", () => {
    const { generate, is, parse } = publicIds;
    const id = generate("user");
    expect([is(id), parse(id).success]).toEqual([true, true]);
  });
});
