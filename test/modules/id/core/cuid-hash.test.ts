import { describe, expect, it } from "vitest";
import { bufToBigInt } from "@paralleldrive/cuid2/src/index";
import { sha3_512 } from "@noble/hashes/sha3";
import { CuidHash } from "../../../../src/modules/id/core/cuid-hash";

describe("CuidHash", () => {
  it.each([
    "",
    "a",
    "lq1x2y3z",
    "0123456789abcdefghijklmnopqrstuvwxyz",
    "ñ ü 漢字",
  ])(
    "hashes %j like cuid2: sha3-512 as a base 36 big integer without its first char",
    (input) => {
      const hash = new CuidHash();

      const value = hash.execute({ input });

      expect(value).toBe(bufToBigInt(sha3_512(input)).toString(36).slice(1));
    },
  );

  it("keeps the leading zero bytes of the digest", () => {
    const hash = new CuidHash();
    // Search for an input whose digest starts with a zero byte
    let input = 0;
    while (sha3_512(String(input))[0] !== 0) input++;

    const value = hash.execute({ input: String(input) });

    expect(value).toBe(
      bufToBigInt(sha3_512(String(input)))
        .toString(36)
        .slice(1),
    );
  });
});
