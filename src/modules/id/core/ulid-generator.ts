import { RandomSource } from "../../../core/random/random-source";
import { ChacaError } from "../../../errors";

/** Crockford's base32, the alphabet of every ULID */
const ENCODING = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const TIME_LENGTH = 10;
const RANDOM_LENGTH = 16;
/** The largest time 10 base32 characters can hold: 2^48 - 1 ms */
const TIME_MAX = 2 ** 48 - 1;

interface Props {
  /** Milliseconds since the epoch encoded in the first 10 characters */
  time: number;
}

/**
 * A [ULID](https://github.com/ulid/spec): the time in 10 characters of
 * Crockford's base32 followed by 16 random ones.
 *
 * Same steps as `factory` of the `ulid` package, which the tests use as the
 * reference: each random character is drawn with one number of the source and
 * written in front of the previous ones, so the same seed gives the same id the
 * package gave. It keeps no state between calls and draws 16 numbers per id.
 */
export class UlidGenerator {
  constructor(private readonly source: RandomSource) {}

  execute({ time }: Props): string {
    return this.encodeTime(time) + this.encodeRandom();
  }

  private encodeTime(time: number): string {
    if (!Number.isInteger(time) || time < 0 || time > TIME_MAX) {
      throw new ChacaError(
        `The time of a ulid must be an integer between 0 and ${TIME_MAX} milliseconds, got ${time}.`,
      );
    }

    let rest = time;
    let encoded = "";

    for (let index = 0; index < TIME_LENGTH; index++) {
      const digit = rest % ENCODING.length;

      encoded = ENCODING.charAt(digit) + encoded;
      rest = (rest - digit) / ENCODING.length;
    }

    return encoded;
  }

  private encodeRandom(): string {
    let encoded = "";

    for (let index = 0; index < RANDOM_LENGTH; index++) {
      encoded = this.randomChar() + encoded;
    }

    return encoded;
  }

  private randomChar(): string {
    const digit = Math.min(
      Math.floor(this.source.next() * ENCODING.length),
      ENCODING.length - 1,
    );

    return ENCODING.charAt(digit);
  }
}
