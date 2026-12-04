import { describe, expect, it } from "vitest";
import { RandomBytes } from "../../../src/core/random/random-bytes";
import { SeededRandomSource } from "../../../src/core/random/seeded-random-source";

describe("# RandomBytes", () => {
  it("returns the requested number of bytes", () => {
    const bytes = new RandomBytes(new SeededRandomSource(1));

    const result = bytes.execute({ size: 16 });

    expect(result).toBeInstanceOf(Uint8Array);
    expect(result).toHaveLength(16);
  });

  it("returns an empty array for size 0", () => {
    const bytes = new RandomBytes(new SeededRandomSource(1));

    expect(bytes.execute({ size: 0 })).toHaveLength(0);
  });

  it("is deterministic with a seeded source", () => {
    const first = new RandomBytes(new SeededRandomSource(9)).execute({
      size: 64,
    });
    const second = new RandomBytes(new SeededRandomSource(9)).execute({
      size: 64,
    });

    expect(Array.from(first)).toEqual(Array.from(second));
  });

  it("maps a source that returns 0 to the byte 0", () => {
    const bytes = new RandomBytes({ next: () => 0 });

    expect(Array.from(bytes.execute({ size: 4 }))).toEqual([0, 0, 0, 0]);
  });

  it("maps a source that returns 0.999… to the byte 255", () => {
    const bytes = new RandomBytes({ next: () => 1 - Number.EPSILON / 2 });

    expect(Array.from(bytes.execute({ size: 4 }))).toEqual([
      255, 255, 255, 255,
    ]);
  });
});
