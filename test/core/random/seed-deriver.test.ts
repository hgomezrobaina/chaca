import { describe, expect, it } from "vitest";
import { SeedDeriver } from "../../../src/core/random/seed-deriver";
import { SubStreamKey } from "../../../src/core/random/sub-stream-key";
import { SubStreamPurpose } from "../../../src/core/random/sub-stream-purpose";
import { NodeRoute } from "../../../src/core/input-tree/core/node/value-object/route";

function keyOf(schema: string, field = "name"): SubStreamKey {
  return new SubStreamKey({
    schema: schema,
    route: new NodeRoute([field]),
    purpose: SubStreamPurpose.Value,
  });
}

function bitsDifferent(a: number, b: number): number {
  let diff = (a ^ b) >>> 0;
  let count = 0;

  while (diff) {
    count += diff & 1;
    diff >>>= 1;
  }

  return count;
}

describe("# SeedDeriver", () => {
  const deriver = new SeedDeriver();

  it("derives the same seed from the same root and key", () => {
    const first = deriver.execute({ seed: 42, key: keyOf("users") });
    const second = deriver.execute({ seed: 42, key: keyOf("users") });

    expect(first).toBe(second);
  });

  it("derives different seeds from different keys", () => {
    const first = deriver.execute({ seed: 42, key: keyOf("users") });
    const second = deriver.execute({ seed: 42, key: keyOf("orders") });

    expect(first).not.toBe(second);
  });

  it("derives different seeds from different roots", () => {
    const first = deriver.execute({ seed: 1, key: keyOf("users") });
    const second = deriver.execute({ seed: 2, key: keyOf("users") });

    expect(first).not.toBe(second);
  });

  it("returns an unsigned 32-bit integer", () => {
    const seeds = [0, -1, 42, Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER];

    for (const seed of seeds) {
      const derived = deriver.execute({ seed: seed, key: keyOf("users") });

      expect(Number.isInteger(derived)).toBe(true);
      expect(derived).toBeGreaterThanOrEqual(0);
      expect(derived).toBeLessThan(2 ** 32);
    }
  });

  it("avalanches: keys that differ in one character differ in about half of the bits", () => {
    let total = 0;
    const samples = 200;

    for (let i = 0; i < samples; i++) {
      const first = deriver.execute({
        seed: 7,
        key: keyOf("users", `field${i}`),
      });
      const second = deriver.execute({
        seed: 7,
        key: keyOf("users", `field${i}x`),
      });

      total += bitsDifferent(first, second);
    }

    const average = total / samples;

    expect(average).toBeGreaterThan(13);
    expect(average).toBeLessThan(19);
  });
});
