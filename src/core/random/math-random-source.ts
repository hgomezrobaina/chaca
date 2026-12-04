import { RandomSource } from "./random-source";

/**
 * The source used when no seed is given: the platform's built-in generator.
 *
 * It is the only place in the library that draws from it directly.
 */
export class MathRandomSource implements RandomSource {
  next(): number {
    return Math.random();
  }
}
