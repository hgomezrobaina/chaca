import { ChacaError } from "../../../errors";

/**
 * Maximum number of candidates a rejection-sampling loop may draw before giving up.
 *
 * Each algorithm accepts well over half of its candidates, so reaching this
 * limit with a healthy source has a probability below 1e-1000. It is only
 * reachable with a source that never satisfies the acceptance test.
 */
export const MAX_REJECTION_ATTEMPTS = 10_000;

export enum RejectionDistribution {
  NORMAL = "normal",
  LOG_NORMAL = "logNormal",
  POISSON = "poisson",
  BINOMIAL = "binomial",
}

export class RejectionLimitError extends ChacaError {
  constructor(readonly distribution: RejectionDistribution) {
    super(
      `The '${distribution}' distribution rejected ${MAX_REJECTION_ATTEMPTS} candidates in a row; the random source never satisfies its acceptance test`,
    );

    this.name = "ChacaError.RejectionLimitError";
  }
}
