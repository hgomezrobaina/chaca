import { describe, expect, it } from "vitest";
import { chaca } from "../../../src";

const schema = chaca.schema({
  id: ({ modules }) => modules.id.uuid(),
  value: ({ modules }) => modules.datatype.int({ min: 0, max: 1_000_000 }),
});

const delay = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const asyncSchema = chaca.schema({
  first: async ({ modules }) => {
    await delay(2);

    return modules.person.firstName();
  },
  last: async ({ modules }) => {
    await delay(1);

    return modules.person.lastName();
  },
  number: ({ modules }) => modules.datatype.int({ min: 0, max: 1_000_000 }),
});

describe("Isolation between generations", () => {
  it("E2E-5: a seeded generation does not freeze the generations without seed", async () => {
    const seededBefore = await schema.array(10, { seed: 3 });
    const freeFirst = await schema.array(10);
    const seededAfter = await schema.array(10, { seed: 3 });
    const freeSecond = await schema.array(10);

    expect(seededAfter).toStrictEqual(seededBefore);
    expect(freeSecond).not.toStrictEqual(freeFirst);
    expect(freeFirst).not.toStrictEqual(seededBefore);
  });

  it("E2E-5: a generation without seed does not alter the next seeded one", async () => {
    const alone = await schema.array(10, { seed: 8 });

    await schema.array(50);
    const afterFree = await schema.array(10, { seed: 8 });

    expect(afterFree).toStrictEqual(alone);
  });

  it("E2E-6: interleaved seeded generations give what each gives alone", async () => {
    const aloneOne = await asyncSchema.array(15, { seed: 1 });
    const aloneTwo = await asyncSchema.array(15, { seed: 2 });

    const [togetherOne, togetherTwo] = await Promise.all([
      asyncSchema.array(15, { seed: 1 }),
      asyncSchema.array(15, { seed: 2 }),
    ]);

    expect(togetherOne).toStrictEqual(aloneOne);
    expect(togetherTwo).toStrictEqual(aloneTwo);
  });
});
