import { SubStreamKey } from "./sub-stream-key";

interface Props {
  seed: number;
  key: SubStreamKey;
}

const TWO_POW_32 = 2 ** 32;
const GOLDEN_RATIO = 0x9e3779b9;
const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/**
 * Derives the seed of a sub-stream from the root seed and its key.
 *
 * The key is hashed and mixed with both halves of the root seed through a
 * strong 32-bit finalizer, so keys that differ in one character give unrelated
 * seeds. Picking streams by adding to the seed would not.
 */
export class SeedDeriver {
  execute({ seed, key }: Props): number {
    const low = seed >>> 0;
    const high = Math.floor(seed / TWO_POW_32) >>> 0;

    let derived = this.mix(this.hash(key.toString()) ^ this.mix(low));
    derived = this.mix(derived ^ this.mix((high ^ GOLDEN_RATIO) >>> 0));

    return derived >>> 0;
  }

  private hash(text: string): number {
    let hash = FNV_OFFSET;

    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, FNV_PRIME);
    }

    return hash >>> 0;
  }

  private mix(value: number): number {
    let h = value >>> 0;

    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;

    return h >>> 0;
  }
}
