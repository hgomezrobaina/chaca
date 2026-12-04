import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createCounter,
  createFingerprint,
  init,
  isCuid,
} from "@paralleldrive/cuid2/src/index";
import { CuidGenerator } from "../../../../src/modules/id/core/cuid-generator";
import { SeededRandomSource } from "../../../../src/core/random/seeded-random-source";
import { RandomSource } from "../../../../src/core/random/random-source";

const COUNTER_MAX = 476782367;
const SEEDS = [0, 1, 7, 42, 1234567, -99, 2 ** 40 + 3, Number.MAX_SAFE_INTEGER];
const TIMES = [
  0,
  Date.parse("2024-01-01T00:00:00.000Z"),
  Date.parse("2031-07-15T12:34:56.789Z"),
];

/**
 * The id `cuid2` itself makes when it draws, in the same order, the same numbers
 * our generator draws: the counter, the fingerprint (with no global object to read),
 * then its own first letter and salt.
 */
interface Cuid2IdProps {
  source: RandomSource;
  time: number;
}

function cuid2Id({ source, time }: Cuid2IdProps): string {
  const random = () => {
    return source.next();
  };
  const counter = createCounter(Math.floor(random() * COUNTER_MAX));
  const fingerprint = createFingerprint({ globalObj: {}, random: random });
  const createId = init({ random, counter, fingerprint, length: 24 });

  vi.setSystemTime(time);

  return createId();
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

describe("CuidGenerator", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("gives the same id as cuid2 for the same random numbers and time", () => {
    vi.useFakeTimers();

    for (const seed of SEEDS) {
      for (const time of TIMES) {
        const generator = new CuidGenerator(new SeededRandomSource(seed));

        const id = generator.execute({ time });

        expect(id).toBe(
          cuid2Id({ source: new SeededRandomSource(seed), time }),
        );
      }
    }
  });

  it("matches cuid2 on every id of a long sequence from one source", () => {
    vi.useFakeTimers();
    const ours = new CuidGenerator(new SeededRandomSource(99));
    const reference = new SeededRandomSource(99);

    for (let index = 0; index < 200; index++) {
      const time = TIMES[1] + index * 37;

      expect(ours.execute({ time })).toBe(cuid2Id({ source: reference, time }));
    }
  });

  it("gives a known id for a known seed and time", () => {
    const generator = new CuidGenerator(new SeededRandomSource(42));

    const id = generator.execute({ time: TIMES[1] });

    expect(id).toBe("kdpwli2j5i4zfz8hxc62o39n");
  });

  it("gives valid cuid2 ids: 24 chars, a letter first, then lowercase base 36", () => {
    const generator = new CuidGenerator(new SeededRandomSource(5));

    for (let index = 0; index < 500; index++) {
      const id = generator.execute({ time: TIMES[1] + index });

      expect(id).toHaveLength(24);
      expect(id).toMatch(/^[a-z][0-9a-z]{23}$/);
      expect(isCuid(id)).toBe(true);
    }
  });

  it("draws the same amount of numbers for every id", () => {
    const counted = countDraws(new SeededRandomSource(3));
    const generator = new CuidGenerator(counted.source);

    generator.execute({ time: TIMES[1] });
    const first = counted.draws();
    generator.execute({ time: TIMES[1] });

    // counter + 32 of fingerprint entropy + first letter + 24 of salt
    expect(first).toBe(58);
    expect(counted.draws() - first).toBe(58);
  });

  it("changes the id when only the time changes", () => {
    const first = new CuidGenerator(new SeededRandomSource(8));
    const second = new CuidGenerator(new SeededRandomSource(8));

    expect(first.execute({ time: TIMES[1] })).not.toBe(
      second.execute({ time: TIMES[2] }),
    );
  });

  it("repeats no id among 10 000 from one source", () => {
    const generator = new CuidGenerator(new SeededRandomSource(11));
    const ids = new Set<string>();

    for (let index = 0; index < 10_000; index++) {
      ids.add(generator.execute({ time: TIMES[1] }));
    }

    expect(ids.size).toBe(10_000);
  });
});
