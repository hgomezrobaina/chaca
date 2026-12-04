import { describe, expect, it } from "vitest";
import { chaca } from "../../../src";

const schema = chaca.schema({
  id: ({ modules }) => modules.id.uuid(),
  value: ({ modules }) => modules.datatype.int({ min: 0, max: 1_000_000 }),
});

describe("Generation without a seed", () => {
  it("E2E-3: two generations without a seed differ", async () => {
    const first = await schema.array(20);
    const second = await schema.array(20);

    expect(second).not.toStrictEqual(first);
  });

  it("E2E-3: two dataset generations without a seed differ", async () => {
    const dataset = chaca.dataset([
      { name: "Item", documents: 20, schema: schema },
    ]);

    const first = await dataset.generate();
    const second = await dataset.generate();

    expect(second).not.toStrictEqual(first);
  });
});
