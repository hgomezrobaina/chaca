import { DatatypeModule } from "../datatype";
import { ArgDate } from "../date";
import { ChacaUtils } from "../../core/utils";
import { RandomBytes } from "../../core/random/random-bytes";
import { factory } from "ulid";
import { init } from "@paralleldrive/cuid2";
import { v4 } from "uuid";
import { customRandom, urlAlphabet } from "nanoid";

export type NanoidProps = {
  length?: number;
};

export type UlidProps = {
  refDate?: ArgDate;
};

const NANOID_DEFAULT_LENGTH = 20;
const CUID_FINGERPRINT_LENGTH = 32;

export class IdModule {
  private readonly randomBytes: RandomBytes;
  private readonly ulidGenerator: (seedTime?: number) => string;
  private readonly nanoidGenerators = new Map<number, () => string>();
  private cuidGenerator: (() => string) | null = null;

  constructor(
    private readonly datatypeModule: DatatypeModule,
    private readonly utils: ChacaUtils,
  ) {
    this.randomBytes = new RandomBytes(this.utils);
    this.ulidGenerator = factory(() => {
      return this.utils.next();
    });
  }

  /**
   * Returns a MongoDB [ObjectId](https://docs.mongodb.com/manual/reference/method/ObjectId/) string.
   *
   * @example
   * modules.id.mongodbId() // 'e175cac316a79afdd0ad3afb'
   *
   * @returns string
   */
  mongodbId(): string {
    return this.datatypeModule.hexadecimal({ case: "lower", length: 24 });
  }

  /**
   * Returns a UUID v4 ([Universally Unique Identifier](https://en.wikipedia.org/wiki/Universally_unique_identifier)).
   *
   * @example
   * modules.id.uuid() // '4136cd0b-d90b-4af7-b485-5d1ded8db252'
   *
   * @returns string
   */
  uuid(): string {
    return v4({
      rng: () => {
        return this.randomBytes.execute({ size: 16 });
      },
    });
  }

  /**
   * Generates a [Nano ID](https://github.com/ai/nanoid).
   *
   * @param length Length of the generated string. Defaults to `20`.
   *
   * @example
   * modules.id.nanoid() // 'ptL0KpX_yRMI98JFr6B3n'
   * modules.id.nanoid({ length: 10 }) // 'VsvwSdm_Am'
   */
  nanoid({ length: ilength }: NanoidProps = {}) {
    const length =
      typeof ilength === "number" && ilength >= 0
        ? ilength
        : NANOID_DEFAULT_LENGTH;

    if (length === 0) {
      return "";
    }

    let generator = this.nanoidGenerators.get(length);

    if (!generator) {
      generator = customRandom(urlAlphabet, length, (size) => {
        return this.randomBytes.execute({ size: size });
      });

      this.nanoidGenerators.set(length, generator);
    }

    return generator();
  }

  /**
   * Generates a [ULID](https://github.com/ulid/javascript)
   *
   * The first 10 characters encode a timestamp. Without `refDate` it is the current time, so
   * the prefix changes between runs even with a seed; pass a `refDate` to make the whole value reproducible.
   *
   * @param args.refDate The date encoded in the timestamp. Defaults to `new Date()`.
   *
   * @example
   * modules.id.ulid() // "01ARZ3NDEKTSV4RRFFQ69G5FAV"
   * modules.id.ulid({ refDate: "2024-01-01T00:00:00.000Z" }) // "01HK153X00V7JXHR0A8CPE3QDX"
   *
   * @returns string
   */
  ulid({ refDate }: UlidProps = {}): string {
    if (refDate === undefined) {
      return this.ulidGenerator();
    }

    return this.ulidGenerator(this.argToDate(refDate).getTime());
  }

  /**
   * Generates a [CUID](https://github.com/paralleldrive/cuid2)
   *
   * `cuid2` hashes the current time into every id, so the value changes between runs even with a
   * seed: the library offers no way to fix the timestamp it reads.
   *
   * @example
   * modules.id.cuid() // "tz4a98xxat96iws9zmbrgj3a"
   *
   * @returns string
   */
  cuid(): string {
    if (this.cuidGenerator === null) {
      this.cuidGenerator = init({
        random: () => {
          return this.utils.next();
        },
        fingerprint: this.cuidFingerprint(),
      });
    }

    return this.cuidGenerator();
  }

  private cuidFingerprint(): string {
    let fingerprint = "";

    while (fingerprint.length < CUID_FINGERPRINT_LENGTH) {
      fingerprint += Math.floor(this.utils.next() * 36).toString(36);
    }

    return fingerprint;
  }

  private argToDate(date: ArgDate): Date {
    if (date instanceof Date) {
      return new Date(date.getTime());
    }

    return new Date(date);
  }
}
