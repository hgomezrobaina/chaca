import { RandomSource } from "./random-source";

/**
 * The source the global `modules` draw from, which a seeded field function can
 * swap for its own stream while it runs.
 *
 * It is the one piece of mutable state in the seed support, and it is internal:
 * `ChacaUtils` only sees a `RandomSource`. A swap is only held across a
 * synchronous call (a field function), never across an `await`, so two seeded
 * generations cannot overlap inside it.
 */
export class RandomBinding implements RandomSource {
  private bound: RandomSource | null = null;

  constructor(private readonly fallback: RandomSource) {}

  next(): number {
    if (this.bound) {
      return this.bound.next();
    }

    return this.fallback.next();
  }

  /**
   * Makes `next()` draw from `source` until `unbind` is called, and returns what
   * was bound before so the caller can restore it.
   */
  bind(source: RandomSource): RandomSource | null {
    const previous = this.bound;
    this.bound = source;

    return previous;
  }

  /**
   * Restores what `bind` returned (`null` when nothing was bound).
   */
  unbind(previous: RandomSource | null): void {
    this.bound = previous;
  }
}
