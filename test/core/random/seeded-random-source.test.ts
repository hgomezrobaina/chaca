import { describe, expect, it } from "vitest";
import { SeededRandomSource } from "../../../src/core/random/seeded-random-source";

function draw(source: SeededRandomSource, count: number): number[] {
  return Array.from({ length: count }, () => source.next());
}

describe("# SeededRandomSource", () => {
  it("gives the same 1000 values for the same seed", () => {
    const first = new SeededRandomSource(42);
    const second = new SeededRandomSource(42);

    expect(draw(first, 1000)).toEqual(draw(second, 1000));
  });

  it("gives a different sequence for a different seed", () => {
    const first = new SeededRandomSource(1);
    const second = new SeededRandomSource(2);

    expect(draw(first, 20)).not.toEqual(draw(second, 20));
  });

  it.each([0, 42, -7, Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER])(
    "keeps every value in [0, 1) for the seed %s",
    (seed) => {
      const source = new SeededRandomSource(seed);

      const values = draw(source, 1000);

      expect(values.every((value) => value >= 0 && value < 1)).toBe(true);
    },
  );

  it("is repeatable on the edge seeds", () => {
    const zero = draw(new SeededRandomSource(0), 50);
    const max = draw(new SeededRandomSource(Number.MAX_SAFE_INTEGER), 50);

    expect(zero).toEqual(draw(new SeededRandomSource(0), 50));
    expect(max).toEqual(
      draw(new SeededRandomSource(Number.MAX_SAFE_INTEGER), 50),
    );
    expect(zero).not.toEqual(max);
  });

  it.each([
    [1, 2 ** 32 + 1],
    [0, 2 ** 32],
    [-1, 2 ** 32 - 1],
    [7, Number.MAX_SAFE_INTEGER - 2 ** 32 + 8],
  ])(
    "gives different sequences for %s and %s, which share the low 32 bits",
    (a, b) => {
      const first = new SeededRandomSource(a);
      const second = new SeededRandomSource(b);

      expect(draw(first, 20)).not.toEqual(draw(second, 20));
    },
  );
});
