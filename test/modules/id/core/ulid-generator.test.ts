import { describe, expect, it } from "vitest";
import { decodeTime, factory } from "ulid";
import { ChacaError } from "../../../../src";
import { UlidGenerator } from "../../../../src/modules/id/core/ulid-generator";
import { SeededRandomSource } from "../../../../src/core/random/seeded-random-source";
import { RandomSource } from "../../../../src/core/random/random-source";

const SEEDS = [0, 1, 7, 42, 1234567, -99, 2 ** 40 + 3, Number.MAX_SAFE_INTEGER];
const TIME_MAX = 2 ** 48 - 1;
const TIMES = [
  0,
  1,
  Date.parse("2024-01-01T00:00:00.000Z"),
  Date.parse("2031-07-15T12:34:56.789Z"),
  TIME_MAX,
];

interface ReferenceProps {
  source: RandomSource;
  time: number;
}

/** The id the `ulid` package makes with the same numbers and time. */
function referenceId({ source, time }: ReferenceProps): string {
  const ulid = factory(() => {
    return source.next();
  });

  return ulid(time);
}

function countDraws(source: RandomSource) {
  let draws = 0;

  const counted: RandomSource = {
    next: () => {
      draws++;

      return source.next();
    },
  };

  return {
    source: counted,
    draws: () => {
      return draws;
    },
  };
}

describe("UlidGenerator", () => {
  it("gives the same id as the ulid package for the same random numbers and time", () => {
    for (const seed of SEEDS) {
      for (const time of TIMES) {
        const generator = new UlidGenerator(new SeededRandomSource(seed));

        const id = generator.execute({ time });

        expect(id).toBe(
          referenceId({ source: new SeededRandomSource(seed), time }),
        );
      }
    }
  });

  it("matches the ulid package on every id of a long sequence from one source", () => {
    const ours = new UlidGenerator(new SeededRandomSource(99));
    const reference = new SeededRandomSource(99);

    for (let index = 0; index < 200; index++) {
      const time = TIMES[2] + index * 37;

      expect(ours.execute({ time })).toBe(
        referenceId({ source: reference, time }),
      );
    }
  });

  it("puts the first number drawn in the last character, like the package", () => {
    const values = [0, ...Array.from({ length: 15 }, () => 0.999)];
    let index = 0;
    const generator = new UlidGenerator({
      next: () => {
        return values[index++];
      },
    });

    const id = generator.execute({ time: 0 });

    expect(id).toBe("0000000000ZZZZZZZZZZZZZZZ0");
  });

  it("keeps a number of 1 inside the alphabet", () => {
    const generator = new UlidGenerator({ next: () => 1 });

    const id = generator.execute({ time: 0 });

    expect(id).toBe("0000000000ZZZZZZZZZZZZZZZZ");
  });

  it("encodes the time in the first 10 characters", () => {
    const generator = new UlidGenerator(new SeededRandomSource(5));

    for (const time of TIMES) {
      const id = generator.execute({ time });

      expect(decodeTime(id)).toBe(time);
    }
  });

  it("gives valid ulids: 26 characters of Crockford's base32", () => {
    const generator = new UlidGenerator(new SeededRandomSource(5));

    for (let index = 0; index < 500; index++) {
      const id = generator.execute({ time: TIMES[2] + index });

      expect(id).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
    }
  });

  it("draws 16 numbers for every id", () => {
    const counted = countDraws(new SeededRandomSource(3));
    const generator = new UlidGenerator(counted.source);

    generator.execute({ time: TIMES[2] });
    const first = counted.draws();
    generator.execute({ time: TIMES[2] });

    expect(first).toBe(16);
    expect(counted.draws() - first).toBe(16);
  });

  it.each([-1, TIME_MAX + 1, 1.5, Number.NaN])(
    "time = %s. should throw a ChacaError",
    (time) => {
      const generator = new UlidGenerator(new SeededRandomSource(1));

      expect(() => generator.execute({ time })).toThrow(ChacaError);
    },
  );
});
