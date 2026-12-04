import { DatatypeModule } from "../datatype";
import { ArgDate } from "../date";
import { ChacaUtils } from "../../core/utils";
import { RandomBytes } from "../../core/random/random-bytes";
import { CuidGenerator } from "./core/cuid-generator";
import { UlidGenerator } from "./core/ulid-generator";
import { v4 } from "uuid";
import { customRandom, urlAlphabet } from "nanoid";

export type NanoidProps = {
  length?: number;
};

export type UlidProps = {
  refDate?: ArgDate;
};

export type CuidProps = {
  refDate?: ArgDate;
};

const NANOID_DEFAULT_LENGTH = 20;

export class IdModule {
  private readonly randomBytes: RandomBytes;
  private readonly ulidGenerator: UlidGenerator;
  private readonly nanoidGenerators = new Map<number, () => string>();
  private readonly cuidGenerator: CuidGenerator;

  constructor(
    private readonly datatypeModule: DatatypeModule,
    private readonly utils: ChacaUtils,
  ) {
    this.randomBytes = new RandomBytes(this.utils);
    this.ulidGenerator = new UlidGenerator(this.utils);
    this.cuidGenerator = new CuidGenerator(this.utils);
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
   * Generates a [ULID](https://github.com/ulid/spec)
   *
   * The first 10 characters encode a timestamp. Without `refDate` it is the current time, so
   * the prefix changes between runs even with a seed; pass a `refDate` to make the whole value reproducible.
   *
   * @param args.refDate The date encoded in the timestamp. Defaults to `new Date()`.
   *
   * @throws ChacaError if `refDate` is not a valid date or falls outside what a ULID can encode
   * (from 1970-01-01 to 2^48 - 1 milliseconds later).
   *
   * @example
   * modules.id.ulid() // "01ARZ3NDEKTSV4RRFFQ69G5FAV"
   * modules.id.ulid({ refDate: "2024-01-01T00:00:00.000Z" }) // "01HK153X00V7JXHR0A8CPE3QDX"
   *
   * @returns string
   */
  ulid({ refDate }: UlidProps = {}): string {
    const time =
      refDate === undefined ? Date.now() : this.argToDate(refDate).getTime();

    return this.ulidGenerator.execute({ time });
  }

  /**
   * Generates a [CUID2](https://github.com/paralleldrive/cuid2)
   *
   * Built with the algorithm of `cuid2`, which hashes a timestamp into every id. Without `refDate`
   * it is the current time, so the value changes between runs even with a seed; pass a `refDate`
   * to make it reproducible.
   *
   * @param args.refDate The date hashed into the id. Defaults to `new Date()`.
   *
   * @example
   * modules.id.cuid() // "tz4a98xxat96iws9zmbrgj3a"
   * modules.id.cuid({ refDate: "2024-01-01T00:00:00.000Z" }) // "k2m9x0c5u7v1q3w8e4r6t0yz"
   *
   * @returns string
   */
  cuid({ refDate }: CuidProps = {}): string {
    const time =
      refDate === undefined ? Date.now() : this.argToDate(refDate).getTime();

    return this.cuidGenerator.execute({ time });
  }

  private argToDate(date: ArgDate): Date {
    if (date instanceof Date) {
      return new Date(date.getTime());
    }

    return new Date(date);
  }
}
