import { describe, expect, it } from "vitest";
import { ChacaError } from "../../../src";
import {
  PoissonAlgorithm,
  POISSON_PTRD_THRESHOLD,
} from "../../../src/modules/distribution/core/poisson/algorithm";
import { PoissonInversionAlgorithm } from "../../../src/modules/distribution/core/poisson/inversion-algorithm";
import { PoissonPtrdAlgorithm } from "../../../src/modules/distribution/core/poisson/ptrd-algorithm";
import { PoissonValidator } from "../../../src/modules/distribution/core/poisson/validator";

interface PlainInversionProps {
  lambda: number;
  u: number;
}

/** The inversion walk without the saturation check: the reference where it ends. */
function plainInversion({ lambda, u }: PlainInversionProps): number {
  let cumulative = Math.exp(-lambda);
  let term = cumulative;
  let k = 0;

  while (u > cumulative) {
    k += 1;
    term *= lambda / k;
    cumulative += term;
  }

  return k;
}

describe("distribution.poisson", () => {
  describe("inversion algorithm", () => {
    it("source = 0.5, lambda = 2. should return exactly 2", () => {
      const algorithm = new PoissonInversionAlgorithm({ next: () => 0.5 });

      expect(algorithm.execute({ lambda: 2 })).toBe(2);
    });

    it("source = 0 (below the first term). should return exactly 0", () => {
      const algorithm = new PoissonInversionAlgorithm({ next: () => 0 });

      expect(algorithm.execute({ lambda: 5 })).toBe(0);
    });

    it("source = 1 - 2^-53, lambda = 29. ends where the CDF stops growing instead of looping forever", () => {
      // P-22: the cumulative sum stalls at 0.9999999999999998, below this u.
      const algorithm = new PoissonInversionAlgorithm({
        next: () => 1 - 2 ** -53,
      });

      const value = algorithm.execute({ lambda: 29 });

      expect(value).toBe(83);
    });

    it("gives the same value as the plain cumulative walk wherever that walk ends", () => {
      const lambdas = [0.3, 1, 4.5, 12, 29.9];
      const us = [0, 0.1, 0.37, 0.5, 0.82, 0.99, 0.999999, 1 - 2 ** -40];

      for (const lambda of lambdas) {
        for (const u of us) {
          const algorithm = new PoissonInversionAlgorithm({ next: () => u });

          const value = algorithm.execute({ lambda });

          expect(value).toBe(plainInversion({ lambda, u }));
        }
      }
    });
  });

  describe("branch dispatch", () => {
    it("lambda below the threshold. delegates to inversion", () => {
      const lambda = POISSON_PTRD_THRESHOLD - 1;

      const orchestrator = new PoissonAlgorithm({ next: () => 0.42 });
      const inversion = new PoissonInversionAlgorithm({ next: () => 0.42 });

      expect(orchestrator.execute({ lambda })).toBe(
        inversion.execute({ lambda }),
      );
    });

    it("lambda at the threshold. delegates to PTRD", () => {
      const lambda = POISSON_PTRD_THRESHOLD;
      const values = [0.3, 0.6, 0.42, 0.77, 0.51, 0.52, 0.49, 0.6];

      const makeSource = () => {
        let i = 0;
        return { next: () => values[i++ % values.length] };
      };

      const orchestrator = new PoissonAlgorithm(makeSource());
      const ptrd = new PoissonPtrdAlgorithm(makeSource());

      expect(orchestrator.execute({ lambda })).toBe(ptrd.execute({ lambda }));
    });
  });

  describe("validator", () => {
    it("lambda = 0. should throw a ChacaError with the exact message", () => {
      const validator = new PoissonValidator();

      expect(() => validator.execute({ lambda: 0 })).toThrow(ChacaError);
      expect(() => validator.execute({ lambda: 0 })).toThrow(
        "lambda must be greater than 0.",
      );
    });

    it("lambda = -1. should throw a ChacaError", () => {
      const validator = new PoissonValidator();

      expect(() => validator.execute({ lambda: -1 })).toThrow(ChacaError);
    });

    it("lambda = 1. should not throw", () => {
      const validator = new PoissonValidator();

      expect(() => validator.execute({ lambda: 1 })).not.toThrow();
    });
  });
});
