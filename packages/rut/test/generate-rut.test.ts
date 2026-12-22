import { describe, expect, it } from "vitest";
import { isValidRut, parseRut } from "@usedix/rut";
import { generateRut } from "@usedix/rut/generate";

// A small seeded generator (mulberry32), so a failing draw can be reproduced.
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function bodyOf(rut: string): number {
  const result = parseRut(rut);
  if (!result.success) throw new Error("generated an invalid RUT");
  return Number(result.value.body);
}

describe("generateRut", () => {
  const random = seeded(20_260_101);

  it("generates RUTs that pass the core's validation", () => {
    const ruts = Array.from({ length: 500 }, () => generateRut({ random }));
    expect(ruts.filter((rut) => !isValidRut(rut))).toEqual([]);
  });

  it("generates Canonical RUTs", () => {
    const ruts = Array.from({ length: 200 }, () => generateRut({ random }));
    expect(ruts.filter((rut) => !/^[1-9]\d{0,7}[\dK]$/.test(rut))).toEqual([]);
  });

  it("keeps every Body within the range", () => {
    const bodies = Array.from({ length: 500 }, () =>
      bodyOf(generateRut({ min: 1000, max: 1010, random })),
    );
    expect(bodies.filter((body) => body < 1000 || body > 1010)).toEqual([]);
  });

  it("returns the one RUT of a single-Body range", () => {
    expect(generateRut({ min: 12_345_678, max: 12_345_678 })).toBe("123456785");
  });

  it.each([
    [() => 0, "10006"],
    [() => 0.999_999_9, "10103"],
  ])("reaches both ends of the range with a custom random source", (random, rut) => {
    expect(generateRut({ min: 1000, max: 1010, random })).toBe(rut);
  });

  it("covers the whole Body range by default", () => {
    expect([
      generateRut({ random: () => 0 }),
      generateRut({ random: () => 0.999_999_999 }),
    ]).toEqual(["19", "999999999"]);
  });

  it("skips repeated-digit Bodies when asked, so the result passes that rule too", () => {
    const rut = generateRut({
      min: 22_222_222,
      max: 22_222_223,
      random: () => 0,
      rejectRepeatedDigits: true,
    });
    expect(isValidRut(rut, { rejectRepeatedDigits: true })).toBe(true);
  });

  it("draws again past a repeated-digit Body, so its neighbour is not favoured", () => {
    // 0 draws the repeated Body 11, then 0.9 draws 13; walking forward would give 12.
    const draws = [0, 0.9];
    const rut = generateRut({
      min: 11,
      max: 13,
      random: () => draws.shift()!,
      rejectRepeatedDigits: true,
    });
    expect(bodyOf(rut)).toBe(13);
  });

  it("falls back to the next allowed Body, wrapping to min, when every draw is repeated", () => {
    const rut = generateRut({
      min: 22_222_221,
      max: 22_222_222,
      random: () => 0.999,
      rejectRepeatedDigits: true,
    });
    expect(bodyOf(rut)).toBe(22_222_221);
  });

  it.each([
    [{ min: 10, max: 9 }],
    [{ min: 0 }],
    [{ max: 100_000_000 }],
    [{ min: 1.5 }],
    [{ max: Number.NaN }],
  ])("throws a RangeError for the invalid bounds %o", (options) => {
    expect(() => generateRut(options)).toThrow(RangeError);
  });

  it("throws a RangeError for a range holding only repeated-digit Bodies", () => {
    expect(() =>
      generateRut({ min: 22_222_222, max: 22_222_222, rejectRepeatedDigits: true }),
    ).toThrow(RangeError);
  });

  it.each([-0.1, 1, Number.NaN, Number.POSITIVE_INFINITY])(
    "throws a RangeError when the random source returns %d, outside [0, 1)",
    (value) => {
      expect(() => generateRut({ min: 1000, max: 1010, random: () => value })).toThrow(RangeError);
    },
  );
});
