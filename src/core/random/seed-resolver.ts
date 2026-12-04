import { SeedValidator } from "./seed-validator";

interface Props {
  seed: number | undefined;
  /** What to use when the call brings no seed of its own */
  fallback: number | null;
}

/**
 * Turns the optional seed of a call into the one the resolvers take: the call's
 * own seed when it brings a valid one, otherwise the fallback (`null` meaning
 * no seed at all).
 */
export class SeedResolver {
  private readonly validator = new SeedValidator();

  execute({ seed, fallback }: Props): number | null {
    if (seed === undefined) {
      return fallback;
    }

    this.validator.execute({ seed: seed });

    return seed;
  }
}
