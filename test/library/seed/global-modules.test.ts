import { describe, expect, it } from "vitest";
import { chaca, modules } from "../../../src";

describe("The modules a field can use", () => {
  it("E2E-8: the global modules are reproducible inside a seeded generation", async () => {
    const schema = chaca.schema({
      name: () => modules.person.firstName(),
      id: () => modules.id.nanoid(),
    });

    const first = await schema.array(15, { seed: 5 });
    const second = await schema.array(15, { seed: 5 });

    expect(second).toStrictEqual(first);
  });

  it("E2E-9: the modules of the props are reproducible after an await", async () => {
    const schema = chaca.schema({
      name: async ({ modules }) => {
        await new Promise((resolve) => setTimeout(resolve, 1));

        return modules.person.firstName();
      },
      id: async ({ modules }) => {
        await Promise.resolve();

        return modules.id.uuid();
      },
    });

    const first = await schema.array(15, { seed: 5 });
    const second = await schema.array(15, { seed: 5 });

    expect(second).toStrictEqual(first);
  });

  it("E2E-8: the global modules are reproducible in the possibleNull and isArray callbacks", async () => {
    const schema = chaca.schema({
      score: {
        type: ({ modules }) => modules.datatype.int({ min: 0, max: 100 }),
        possibleNull: () => modules.datatype.float({ min: 0, max: 1 }),
      },
      tags: {
        type: ({ modules }) => modules.lorem.words(),
        isArray: () => modules.datatype.int({ min: 0, max: 5 }),
      },
    });

    const first = await schema.array(30, { seed: 5 });
    const second = await schema.array(30, { seed: 5 });

    expect(second).toStrictEqual(first);
  });

  it("E2E-8: the global modules are reproducible in a probability chance", async () => {
    const schema = chaca.schema({
      plan: chaca.probability([
        {
          value: "free",
          chance: () => modules.datatype.float({ min: 0, max: 1 }),
        },
        { value: "pro", chance: 0.5 },
      ]),
    });

    const first = await schema.array(30, { seed: 5 });
    const second = await schema.array(30, { seed: 5 });

    expect(second).toStrictEqual(first);
  });

  it("E2E-8: the global modules are reproducible in a pick count", async () => {
    const schema = chaca.schema({
      tags: chaca.pick({
        values: ["a", "b", "c", "d", "e"],
        count: () => modules.datatype.int({ min: 0, max: 5 }),
      }),
    });

    const first = await schema.array(30, { seed: 5 });
    const second = await schema.array(30, { seed: 5 });

    expect(second).toStrictEqual(first);
  });

  it("E2E-8: the global modules are reproducible in a ref where", async () => {
    const author = chaca.schema({
      id: chaca.key(({ modules }) => modules.id.uuid()),
    });
    const book = chaca.schema({
      author: chaca.ref("Author.id", {
        where: () => modules.datatype.boolean(),
        nullOnEmpty: true,
      }),
    });
    const dataset = () => {
      return chaca.dataset([
        { name: "Author", documents: 10, schema: author },
        { name: "Book", documents: 10, schema: book },
      ]);
    };

    const first = await dataset().generate({ seed: 5 });
    const second = await dataset().generate({ seed: 5 });

    expect(second).toStrictEqual(first);
  });

  it("E2E-9: the callbacks receive the seeded modules in their props", async () => {
    const schema = chaca.schema({
      score: {
        type: ({ modules }) => modules.datatype.int({ min: 0, max: 100 }),
        possibleNull: async ({ modules }) => {
          await Promise.resolve();

          return modules.datatype.float({ min: 0, max: 1 });
        },
        isArray: async ({ modules }) => {
          await Promise.resolve();

          return modules.datatype.int({ min: 0, max: 3 });
        },
      },
      plan: chaca.probability([
        {
          value: "free",
          chance: async ({ modules }) => {
            await Promise.resolve();

            return modules.datatype.float({ min: 0, max: 1 });
          },
        },
        { value: "pro", chance: 0.5 },
      ]),
    });

    const first = await schema.array(30, { seed: 5 });
    const second = await schema.array(30, { seed: 5 });

    expect(second).toStrictEqual(first);
  });
});
