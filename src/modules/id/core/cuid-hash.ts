import { sha3_512 } from "@noble/hashes/sha3";

const BITS_PER_BYTE = BigInt(8);

interface Props {
  input: string;
}

/**
 * The hash of CUID2: SHA3-512 of the input, read as a big integer and written
 * in base 36, without its first character (it would bias the histogram).
 *
 * Same steps as `hash` in `@paralleldrive/cuid2`; the tests check it against it.
 */
export class CuidHash {
  execute({ input }: Props): string {
    const bytes = sha3_512(input);

    let value = BigInt(0);
    for (const byte of bytes) {
      value = (value << BITS_PER_BYTE) + BigInt(byte);
    }

    return value.toString(36).slice(1);
  }
}
