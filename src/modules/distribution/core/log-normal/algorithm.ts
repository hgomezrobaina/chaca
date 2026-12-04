import { RandomSource } from "../random-source";
import { NormalAlgorithm } from "../normal/algorithm";
import { RejectionDistribution } from "../rejection-limit";

interface Props {
  mean: number;
  standardDeviation: number;
}

export class LogNormalAlgorithm {
  constructor(private readonly source: RandomSource) {}

  /**
   * By definition: `exp(normal(mean, standardDeviation))`, where `mean` and
   * `standardDeviation` are the parameters of the underlying normal
   * distribution of `ln(X)`, not of `X` itself.
   */
  execute({ mean, standardDeviation }: Props): number {
    const normalAlgorithm = new NormalAlgorithm(
      this.source,
      RejectionDistribution.LOG_NORMAL,
    );

    return Math.exp(normalAlgorithm.execute({ mean, standardDeviation }));
  }
}
