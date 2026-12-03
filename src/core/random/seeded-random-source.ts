import { uniformFloat64 } from "pure-rand/distribution/uniformFloat64";
import { xoroshiro128plus } from "pure-rand/generator/xoroshiro128plus";
import { RandomGenerator } from "pure-rand/types/RandomGenerator";
import { RandomSource } from "./random-source";

/**
 * A deterministic source: the same seed always yields the same sequence.
 *
 * `uniformFloat64` gives a float in `[0, 1)` with 53 bits of randomness, which
 * is the `RandomSource` contract. The raw `next()` of the generator is a signed
 * 32-bit integer, so it is not divided by hand.
 */
export class SeededRandomSource implements RandomSource {
  private readonly generator: RandomGenerator;

  constructor(seed: number) {
    this.generator = xoroshiro128plus(seed);
  }

  next(): number {
    return uniformFloat64(this.generator);
  }
}
