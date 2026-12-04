import { RandomSource } from "../random-source";
import {
  MAX_REJECTION_ATTEMPTS,
  RejectionDistribution,
  RejectionLimitError,
} from "../rejection-limit";

interface Props {
  mean: number;
  standardDeviation: number;
}

export class NormalAlgorithm {
  constructor(
    private readonly source: RandomSource,
    private readonly distribution: RejectionDistribution = RejectionDistribution.NORMAL,
  ) {}

  /**
   * Marsaglia polar method: rejection sampling over the unit circle, avoiding
   * `sin`/`cos` (faster and numerically more robust than Box-Muller).
   *
   * Each accepted point `(x, y)` yields two independent standard normal
   * values, `x * multiplier` and `y * multiplier`. This implementation keeps
   * only the first and discards the second on purpose: caching it would halve
   * the number of `source.next()` calls, but it would also make two
   * consecutive results depend on each other instead of each call being
   * independent — hidden state that complicates both exact tests and a
   * future seed.
   *
   * Period: the sources Chaca seeds use xoroshiro128+, whose period is
   * 2^128 − 1 (Blackman & Vigna, https://prng.di.unimi.it/, consulted
   * 2026-12-04). The loop is still capped at `MAX_REJECTION_ATTEMPTS`
   * candidates and throws a `ChacaError` past it.
   */
  execute({ mean, standardDeviation }: Props): number {
    let x: number;
    let y: number;
    let s: number;
    let attempts = 0;

    do {
      if (attempts++ >= MAX_REJECTION_ATTEMPTS) {
        throw new RejectionLimitError(this.distribution);
      }

      x = 2 * this.source.next() - 1;
      y = 2 * this.source.next() - 1;
      s = x * x + y * y;
    } while (s >= 1 || s === 0);

    const multiplier = Math.sqrt((-2 * Math.log(s)) / s);

    return mean + standardDeviation * x * multiplier;
  }
}
