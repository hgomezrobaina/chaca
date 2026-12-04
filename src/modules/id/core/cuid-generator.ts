import { RandomSource } from "../../../core/random/random-source";
import { CuidHash } from "./cuid-hash";

/** Length of the id, `defaultLength` of `cuid2` */
const CUID_LENGTH = 24;
/** Length of the fingerprint, `bigLength` of `cuid2` */
const FINGERPRINT_LENGTH = 32;
/** Upper bound of the counter, `initialCountMax` of `cuid2` */
const COUNTER_MAX = 476782367;
const ALPHABET = "abcdefghijklmnopqrstuvwxyz";

interface Props {
  /** Milliseconds since the epoch hashed into the id */
  time: number;
}

/**
 * A CUID2 built with the algorithm of `@paralleldrive/cuid2`: a random letter
 * followed by the hash of `time + salt + counter + fingerprint`.
 *
 * Unlike `cuid2`, it keeps no state between calls and takes the time as an
 * argument: the counter and the fingerprint are drawn for each id from the
 * same source as the salt, so every id draws the same amount of numbers and,
 * with a seeded source and a fixed time, the id is reproducible. The
 * fingerprint is the one `cuid2` makes when there is no global object to read.
 */
export class CuidGenerator {
  private readonly hash = new CuidHash();

  constructor(private readonly source: RandomSource) {}

  execute({ time }: Props): string {
    const counter = Math.floor(this.source.next() * COUNTER_MAX);
    const fingerprint = this.fingerprint();
    const firstLetter =
      ALPHABET[Math.floor(this.source.next() * ALPHABET.length)];
    const salt = this.entropy(CUID_LENGTH);

    const hash = this.hash.execute({
      input: time.toString(36) + salt + counter.toString(36) + fingerprint,
    });

    return firstLetter + hash.substring(1, CUID_LENGTH);
  }

  private fingerprint(): string {
    const hash = this.hash.execute({ input: this.entropy(FINGERPRINT_LENGTH) });

    return hash.substring(0, FINGERPRINT_LENGTH);
  }

  private entropy(length: number): string {
    let entropy = "";

    while (entropy.length < length) {
      entropy += Math.floor(this.source.next() * 36).toString(36);
    }

    return entropy;
  }
}
