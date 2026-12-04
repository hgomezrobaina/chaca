const GOLDEN_GAMMA = BigInt("0x9e3779b97f4a7c15");
const MIX_1 = BigInt("0xbf58476d1ce4e5b9");
const MIX_2 = BigInt("0x94d049bb133111eb");
const SHIFT_30 = BigInt(30);
const SHIFT_27 = BigInt(27);
const SHIFT_31 = BigInt(31);

/**
 * SplitMix64: the generator Vigna recommends to fill the state of a xoroshiro
 * from one 64-bit seed (https://prng.di.unimi.it/xoroshiro128plus.c).
 *
 * It takes the whole safe-integer seed, so two seeds that only differ above
 * bit 31 still give different states. It only seeds; it never draws the data.
 */
export class SplitMix64 {
  private state: bigint;

  constructor(seed: number) {
    this.state = BigInt.asUintN(64, BigInt(seed));
  }

  /** The next 64-bit output, as an unsigned `bigint`. */
  next(): bigint {
    this.state = BigInt.asUintN(64, this.state + GOLDEN_GAMMA);

    let z = this.state;
    z = BigInt.asUintN(64, (z ^ (z >> SHIFT_30)) * MIX_1);
    z = BigInt.asUintN(64, (z ^ (z >> SHIFT_27)) * MIX_2);

    return z ^ (z >> SHIFT_31);
  }
}
