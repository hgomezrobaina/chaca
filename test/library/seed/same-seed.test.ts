import fs from "fs";
import path from "path";
import { afterAll, describe, expect, it } from "vitest";
import { chaca } from "../../../src";

const author = chaca.schema({
  id: chaca.key(({ modules }) => modules.id.uuid()),
  name: ({ modules }) => modules.person.fullName(),
  score: ({ modules }) => modules.distribution.normal(),
});

const book = chaca.schema({
  id: chaca.key(({ modules }) => modules.id.nanoid()),
  title: ({ modules }) => modules.lorem.words(),
  author: chaca.ref("Author.id"),
});

function dataset() {
  return chaca.dataset([
    { name: "Author", documents: 20, schema: author },
    { name: "Book", documents: 30, schema: book },
  ]);
}

const folders: string[] = [];

function tempFolder(): string {
  fs.mkdirSync("data", { recursive: true });

  const folder = fs.mkdtempSync(path.join("data", "seed-"));

  folders.push(folder);

  return folder;
}

function readAll(files: string[]): string[] {
  return files.map((file) => fs.readFileSync(file, "utf-8"));
}

afterAll(() => {
  for (const folder of folders) {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

describe("Same seed gives the same result", () => {
  it("E2E-1: Schema.object gives the same document with seed 42", async () => {
    const first = await author.object({ seed: 42 });
    const second = await author.object({ seed: 42 });

    expect(second).toStrictEqual(first);
  });

  it("E2E-1: Schema.array gives the same documents with seed 42", async () => {
    const first = await author.array(25, { seed: 42 });
    const second = await author.array(25, { seed: 42 });

    expect(second).toStrictEqual(first);
  });

  it("E2E-1: Schema.transform gives the same files with seed 42", async () => {
    const config = { filename: "authors", format: "json", seed: 42 } as const;

    const first = await author.transform(10, config);
    const second = await author.transform(10, config);

    expect(second).toStrictEqual(first);
  });

  it("E2E-1: Schema.export writes the same files with seed 42", async () => {
    const config = { filename: "authors", format: "json", seed: 42 } as const;

    const first = await author.export(10, {
      ...config,
      location: tempFolder(),
    });
    const second = await author.export(10, {
      ...config,
      location: tempFolder(),
    });

    expect(readAll(second)).toStrictEqual(readAll(first));
  });

  it("E2E-1: Schema.export gives the documents of Schema.array whatever the filename", async () => {
    const documents = await author.array(10, { seed: 42 });

    const [first] = await author.export(10, {
      filename: "authors",
      format: "json",
      location: tempFolder(),
      seed: 42,
    });
    const [second] = await author.export(10, {
      filename: "writers",
      format: "json",
      location: tempFolder(),
      seed: 42,
    });

    const firstFile = JSON.parse(fs.readFileSync(first, "utf-8")) as {
      authors: unknown[];
    };
    const secondFile = JSON.parse(fs.readFileSync(second, "utf-8")) as {
      writers: unknown[];
    };

    expect(firstFile.authors).toStrictEqual(documents);
    expect(secondFile.writers).toStrictEqual(documents);
  });

  it("E2E-1: Dataset.generate gives the same data with seed 42", async () => {
    const first = await dataset().generate({ seed: 42 });
    const second = await dataset().generate({ seed: 42 });

    expect(second).toStrictEqual(first);
  });

  it("E2E-1: Dataset.transform gives the same files with seed 42", async () => {
    const config = { filename: "library", format: "json", seed: 42 } as const;

    const first = await dataset().transform(config);
    const second = await dataset().transform(config);

    expect(second).toStrictEqual(first);
  });

  it("E2E-1: Dataset.export writes the same files with seed 42", async () => {
    const config = { filename: "library", format: "json", seed: 42 } as const;

    const first = await dataset().export({ ...config, location: tempFolder() });
    const second = await dataset().export({
      ...config,
      location: tempFolder(),
    });

    expect(readAll(second)).toStrictEqual(readAll(first));
  });

  it("E2E-2: different seeds give different documents", async () => {
    const first = await author.array(25, { seed: 1 });
    const second = await author.array(25, { seed: 2 });

    expect(second).not.toStrictEqual(first);
  });

  it("E2E-2: different seeds give a different dataset", async () => {
    const first = await dataset().generate({ seed: 1 });
    const second = await dataset().generate({ seed: 2 });

    expect(second).not.toStrictEqual(first);
  });
});
