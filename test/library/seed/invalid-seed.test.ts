import { describe, expect, it } from "vitest";
import { chaca, Errors } from "../../../src";

const schema = chaca.schema({
  value: ({ modules }) => modules.datatype.int({ min: 0, max: 10 }),
});

describe("Invalid seed", () => {
  it.each([1.5, NaN])(
    "E2E-4: Schema.object rejects the seed %s with InvalidSeedError",
    async (seed) => {
      await expect(schema.object({ seed: seed })).rejects.toThrow(
        Errors.InvalidSeedError,
      );
    },
  );

  it.each([1.5, NaN])(
    "E2E-4: Schema.array throws InvalidSeedError for the seed %s",
    (seed) => {
      expect(() => schema.array(3, { seed: seed })).toThrow(
        Errors.InvalidSeedError,
      );
    },
  );

  it.each([1.5, NaN])(
    "E2E-4: Dataset.generate rejects the seed %s with InvalidSeedError",
    async (seed) => {
      const dataset = chaca.dataset([
        { name: "Item", documents: 3, schema: schema },
      ]);

      await expect(dataset.generate({ seed: seed })).rejects.toThrow(
        Errors.InvalidSeedError,
      );
    },
  );

  it("E2E-4: chaca.seeded rejects an invalid seed", () => {
    expect(() => chaca.seeded({ seed: 1.5 })).toThrow(Errors.InvalidSeedError);
  });
});
