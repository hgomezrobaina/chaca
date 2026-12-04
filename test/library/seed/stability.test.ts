import { describe, expect, it } from "vitest";
import { chaca } from "../../../src";

const SEED = 2024;

const alpha = chaca.schema({
  id: chaca.key(({ modules }) => modules.id.uuid()),
  name: ({ modules }) => modules.person.fullName(),
  age: ({ modules }) => modules.datatype.int({ min: 1, max: 99 }),
  note: ({ modules }) => modules.lorem.words(),
});

const alphaWithExtraField = chaca.schema({
  id: chaca.key(({ modules }) => modules.id.uuid()),
  name: ({ modules }) => modules.person.fullName(),
  age: ({ modules }) => modules.datatype.int({ min: 1, max: 99 }),
  note: ({ modules }) => modules.lorem.words(),
  extra: ({ modules }) => modules.internet.email(),
});

const alphaWithNullableNote = chaca.schema({
  id: chaca.key(({ modules }) => modules.id.uuid()),
  name: ({ modules }) => modules.person.fullName(),
  age: ({ modules }) => modules.datatype.int({ min: 1, max: 99 }),
  note: {
    type: ({ modules }) => modules.lorem.words(),
    possibleNull: 0.5,
  },
});

const beta = chaca.schema({
  id: chaca.key(({ modules }) => modules.id.nanoid()),
  title: ({ modules }) => modules.lorem.words(),
  price: ({ modules }) => modules.datatype.int({ min: 1, max: 500 }),
  owner: chaca.ref("Alpha.id"),
});

function omit(rows: object[], key: string) {
  return rows.map((row) => {
    const copy: Record<string, unknown> = { ...row };

    delete copy[key];

    return copy;
  });
}

describe("Stability against changes in the definition", () => {
  const baseline = chaca
    .dataset([
      { name: "Alpha", documents: 50, schema: alpha },
      { name: "Beta", documents: 30, schema: beta },
    ])
    .generate({ seed: SEED });

  it("E2E-11: changing the count of a schema leaves the rest unchanged (but the refs that point to it)", async () => {
    const base = await baseline;

    const changed = await chaca
      .dataset([
        { name: "Alpha", documents: 51, schema: alpha },
        { name: "Beta", documents: 30, schema: beta },
      ])
      .generate({ seed: SEED });

    expect(changed.Alpha).toHaveLength(51);
    expect(changed.Alpha.slice(0, 50)).toStrictEqual(base.Alpha);
    expect(omit(changed.Beta, "owner")).toStrictEqual(omit(base.Beta, "owner"));
  });

  it("E2E-12: adding a field keeps the previous fields and the other schemas", async () => {
    const base = await baseline;

    const changed = await chaca
      .dataset([
        { name: "Alpha", documents: 50, schema: alphaWithExtraField },
        { name: "Beta", documents: 30, schema: beta },
      ])
      .generate({ seed: SEED });

    expect(omit(changed.Alpha, "extra")).toStrictEqual(base.Alpha);
    expect(changed.Beta).toStrictEqual(base.Beta);
  });

  it("E2E-13: reordering the schemas keeps the data of each one", async () => {
    const base = await baseline;

    const changed = await chaca
      .dataset(
        [
          { name: "Alpha", documents: 50, schema: alpha },
          { name: "Beta", documents: 30, schema: beta },
        ].reverse(),
      )
      .generate({ seed: SEED });

    expect(changed.Alpha).toStrictEqual(base.Alpha);
    expect(changed.Beta).toStrictEqual(base.Beta);
  });

  it("E2E-14: turning on possibleNull in a field keeps the other fields", async () => {
    const base = await baseline;

    const changed = await chaca
      .dataset([
        { name: "Alpha", documents: 50, schema: alphaWithNullableNote },
        { name: "Beta", documents: 30, schema: beta },
      ])
      .generate({ seed: SEED });

    expect(
      (changed.Alpha as { note: string | null }[]).some(
        (row) => row.note === null,
      ),
    ).toBe(true);
    expect(omit(changed.Alpha, "note")).toStrictEqual(omit(base.Alpha, "note"));
    expect(changed.Beta).toStrictEqual(base.Beta);
  });
});
