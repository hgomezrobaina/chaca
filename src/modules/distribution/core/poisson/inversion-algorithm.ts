import { RandomSource } from "../random-source";

interface Props {
  lambda: number;
}

/**
 * Inversion by cumulative product: walks the Poisson PMF term by term
 * (`p(k+1) = p(k) * lambda / (k + 1)`), accumulating the CDF until it passes
 * `u`. Exact, but `O(lambda)` steps, so it is only used below
 * `POISSON_PTRD_THRESHOLD`.
 */
export class PoissonInversionAlgorithm {
  constructor(private readonly source: RandomSource) {}

  execute({ lambda }: Props): number {
    const u = this.source.next();
    const limit = Math.exp(-lambda);

    let cumulativeProbability = limit;
    let term = limit;
    let k = 0;

    while (u > cumulativeProbability) {
      const next = k + 1;
      const nextTerm = term * (lambda / next);
      const nextCumulative = cumulativeProbability + nextTerm;

      // The CDF no longer grows in floating point: the mass left in the tail is
      // below what a double can add to it, so no later `k` can pass a `u` this
      // close to 1. Without this check the loop never ends (lambda = 29 with
      // u = 1 - 2^-53 stalls at 0.9999999999999998).
      if (nextCumulative === cumulativeProbability) {
        break;
      }

      k = next;
      term = nextTerm;
      cumulativeProbability = nextCumulative;
    }

    return k;
  }
}
