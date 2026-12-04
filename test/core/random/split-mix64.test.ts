import { describe, expect, it } from "vitest";
import { SplitMix64 } from "../../../src/core/random/split-mix64";

describe("# SplitMix64", () => {
  it("matches the reference output for the seed 0", () => {
    const generator = new SplitMix64(0);

    const value = generator.next();

    expect(value).toBe(BigInt("0xe220a8397b1dcdaf"));
  });

  it("matches the reference outputs for the seed 1234567", () => {
    const generator = new SplitMix64(1234567);

    const first = generator.next();
    const second = generator.next();

    expect(first).toBe(BigInt("6457827717110365317"));
    expect(second).toBe(BigInt("3203168211198807973"));
  });

  it("takes the bits above 32 into account", () => {
    const low = new SplitMix64(1);
    const high = new SplitMix64(2 ** 32 + 1);

    expect(high.next()).not.toBe(low.next());
  });

  it("reads a negative seed as its 64-bit two's complement", () => {
    const negative = new SplitMix64(-1);

    const value = negative.next();

    expect(value).toBeGreaterThanOrEqual(BigInt(0));
    expect(value).toBeLessThan(BigInt(2) ** BigInt(64));
  });
});
