import { RandomSource } from "./random-source";

interface Props {
  size: number;
}

/**
 * Fills a byte array from a `RandomSource`, so the id libraries that ask for
 * random bytes draw from the same source as everything else.
 */
export class RandomBytes {
  constructor(private readonly source: RandomSource) {}

  execute({ size }: Props): Uint8Array {
    const bytes = new Uint8Array(size);

    for (let i = 0; i < size; i++) {
      bytes[i] = Math.floor(this.source.next() * 256);
    }

    return bytes;
  }
}
