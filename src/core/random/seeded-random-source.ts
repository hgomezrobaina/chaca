import { uniformFloat64 } from "pure-rand/distribution/uniformFloat64";
import { xoroshiro128plusFromState } from "pure-rand/generator/xoroshiro128plus";
import { RandomGenerator } from "pure-rand/types/RandomGenerator";
import { RandomSource } from "./random-source";
import { SplitMix64 } from "./split-mix64";

const SHIFT_32 = BigInt(32);

/**
 * A deterministic source: the same seed always yields the same sequence.
 *
 * `uniformFloat64` gives a float in `[0, 1)` with 53 bits of randomness, which
 * is the `RandomSource` contract. The raw `next()` of the generator is a signed
 * 32-bit integer, so it is not divided by hand.
 *
 * The 128-bit state is filled with SplitMix64 from the whole seed, as the
 * xoroshiro authors recommend: `xoroshiro128plus(seed)` alone keeps only the
 * low 32 bits, so seeds such as `1` and `2 ** 32 + 1` would give the same data.
 */
export class SeededRandomSource implements RandomSource {
  private readonly generator: RandomGenerator;

  constructor(seed: number) {
    const seeder = new SplitMix64(seed);
    const first = seeder.next();
    const second = seeder.next();

    // pure-rand's state order: high and low half of each 64-bit word
    this.generator = xoroshiro128plusFromState([
      this.int32(first >> SHIFT_32),
      this.int32(first),
      this.int32(second >> SHIFT_32),
      this.int32(second),
    ]);
  }

  next(): number {
    return uniformFloat64(this.generator);
  }

  private int32(value: bigint): number {
    return Number(BigInt.asIntN(32, value));
  }
}
