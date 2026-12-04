import { describe, expect, it } from "vitest";
import { chaca } from "../../../src";

const author = chaca.schema({
  id: chaca.key(({ modules }) => modules.id.uuid()),
  level: ({ modules }) => modules.datatype.int({ min: 0, max: 9 }),
});

const book = chaca.schema({
  id: chaca.key(({ modules }) => modules.id.nanoid()),
  author: chaca.ref("Author.id"),
});

const uniqueBook = chaca.schema({
  id: chaca.key(({ modules }) => modules.id.nanoid()),
  author: chaca.ref("Author.id", { unique: true }),
});

const filteredBook = chaca.schema({
  id: chaca.key(({ modules }) => modules.id.nanoid()),
  author: chaca.ref("Author.id", {
    where: ({ refFields }) => refFields.level >= 5,
  }),
});

function dataset(target: typeof book) {
  return chaca.dataset([
    { name: "Author", documents: 25, schema: author },
    { name: "Book", documents: 10, schema: target },
  ]);
}

interface AuthorRow {
  id: string;
  level: number;
}

interface BookRow {
  id: string;
  author: string;
}

describe("Relational datasets with a seed", () => {
  it("E2E-10: the same seed gives the same documents, keys and relations", async () => {
    const first = await dataset(book).generate({ seed: 99 });
    const second = await dataset(book).generate({ seed: 99 });
    const authorIds = (first.Author as AuthorRow[]).map((row) => row.id);

    expect(second).toStrictEqual(first);
    expect(
      (first.Book as BookRow[]).every((row) => authorIds.includes(row.author)),
    ).toBe(true);
  });

  it("E2E-16: ref with unique gives the same result and stays unique", async () => {
    const first = await dataset(uniqueBook).generate({ seed: 4 });
    const second = await dataset(uniqueBook).generate({ seed: 4 });
    const refs = (first.Book as BookRow[]).map((row) => row.author);

    expect(second).toStrictEqual(first);
    expect(new Set(refs).size).toBe(refs.length);
  });

  it("E2E-16: ref with where gives the same result and honours the filter", async () => {
    const first = await dataset(filteredBook).generate({ seed: 4 });
    const second = await dataset(filteredBook).generate({ seed: 4 });
    const levelOf = new Map(
      (first.Author as AuthorRow[]).map((row) => [row.id, row.level]),
    );

    expect(second).toStrictEqual(first);
    expect(
      (first.Book as BookRow[]).every(
        (row) => (levelOf.get(row.author) as number) >= 5,
      ),
    ).toBe(true);
  });
});
