/**
 * Pieces of `cuid2` that its source exports and its public entry leaves out.
 * The tests use them as the reference implementation of the algorithm.
 */
declare module "@paralleldrive/cuid2/src/index" {
  export function init(options: {
    random: () => number;
    counter: () => number;
    length: number;
    fingerprint: string;
  }): () => string;
  export function createCounter(count: number): () => number;
  export function createFingerprint(options: {
    globalObj: object;
    random: () => number;
  }): string;
  export function bufToBigInt(buffer: Uint8Array): bigint;
  export function isCuid(id: string): boolean;
}
