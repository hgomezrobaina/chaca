import { describe, expect, it } from "vitest";
import { SeedValidator } from "../../../src/core/random/seed-validator";
import { InvalidSeedError } from "../../../src/errors";

describe("# SeedValidator", () => {
  const validator = new SeedValidator();

  it.each([0, 42, -7, Number.MAX_SAFE_INTEGER])("accepts %s", (seed) => {
    expect(() => validator.execute({ seed: seed })).not.toThrow();
  });

  it.each([1.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1])(
    "rejects %s with InvalidSeedError",
    (seed) => {
      expect(() => validator.execute({ seed: seed })).toThrow(InvalidSeedError);
    },
  );

  it("names the received seed in the message", () => {
    expect(() => validator.execute({ seed: 1.5 })).toThrow(
      "The seed must be a safe integer, received '1.5'",
    );
  });
});
