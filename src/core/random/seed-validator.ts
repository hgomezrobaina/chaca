import { InvalidSeedError } from "../../errors";

interface Props {
  seed: number;
}

export class SeedValidator {
  execute({ seed }: Props): void {
    if (!Number.isSafeInteger(seed)) {
      throw new InvalidSeedError(seed);
    }
  }
}
