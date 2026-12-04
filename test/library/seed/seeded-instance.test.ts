import { afterAll, describe, expect, it } from "vitest";
import { chaca, Language } from "../../../src";
import { es } from "../../../src/locales/es";

function nouns(instance: typeof chaca) {
  return instance.schema({
    noun: ({ modules }) => modules.word.noun({ language: Language.Spanish }),
  });
}

describe("chaca.seeded", () => {
  afterAll(() => {
    chaca.modules.registerLocale(es);
  });

  it("E2E-7: two instances with the same seed give the same data", async () => {
    const definition = {
      id: ({ modules }: { modules: typeof chaca.modules }) => modules.id.uuid(),
      name: ({ modules }: { modules: typeof chaca.modules }) =>
        modules.person.fullName(),
    };

    const first = await chaca.seeded({ seed: 7 }).schema(definition).array(10);
    const second = await chaca.seeded({ seed: 7 }).schema(definition).array(10);
    const unseeded = await chaca.schema(definition).array(10);

    expect(second).toStrictEqual(first);
    expect(unseeded).not.toStrictEqual(first);
  });

  it("E2E-7: the modules of a seeded instance are reproducible", () => {
    const first = chaca.seeded({ seed: 7 }).modules.person.fullName();
    const second = chaca.seeded({ seed: 7 }).modules.person.fullName();

    expect(second).toBe(first);
  });

  it("E2E-7: seeds that only differ above bit 31 give different modules", () => {
    const low = chaca.seeded({ seed: 1 });
    const high = chaca.seeded({ seed: 2 ** 32 + 1 });

    const lowValues = [1, 2, 3].map(() => low.modules.datatype.int());
    const highValues = [1, 2, 3].map(() => high.modules.datatype.int());

    expect(highValues).not.toEqual(lowValues);
  });

  it("E2E-36: a seeded instance keeps the locales registered before it", async () => {
    chaca.modules.registerLocale(es);

    const seeded = chaca.seeded({ seed: 11 });
    const data = await nouns(seeded).array(20);

    for (const row of data) {
      expect(es.word.nouns).toContain(row.noun);
    }
  });

  it("E2E-36: a locale registered after seeded() does not reach it", async () => {
    chaca.modules.registerLocale(es);
    const seeded = chaca.seeded({ seed: 11 });
    const before = await nouns(seeded).array(20);

    chaca.modules.registerLocale({
      ...es,
      word: { ...es.word, nouns: ["replaced"] },
    });

    const sameInstance = await nouns(seeded).array(20);

    expect(sameInstance).toStrictEqual(before);
  });
});
