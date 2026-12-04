import { describe, expect, it } from "vitest";
import { chaca } from "../../../src";

const REF_DATE = "2024-01-01T00:00:00.000Z";
const SIGNUP_FROM = "2020-01-01T00:00:00.000Z";

const user = chaca.schema({
  id: chaca.key(chaca.sequence()),
  uuid: ({ modules }) => modules.id.uuid(),
  ulid: ({ modules }) => modules.id.ulid({ refDate: REF_DATE }),
  cuid: ({ modules }) => modules.id.cuid({ refDate: REF_DATE }),
  name: ({ modules }) => modules.person.fullName(),
  email: ({ modules }) => modules.internet.email(),
  bio: {
    type: ({ modules }) => modules.lorem.words({ count: 4 }),
    possibleNull: 0.3,
  },
  score: ({ modules }) =>
    modules.distribution.normal({ mean: 50, standardDeviation: 10 }),
  visits: ({ modules }) => modules.distribution.poisson({ lambda: 4 }),
  signup: ({ modules }) =>
    modules.date.between({ from: SIGNUP_FROM, to: REF_DATE }),
  // Without bounds `between` picks its own range: it must not depend on the
  // time zone of the machine that runs the test.
  anyDate: ({ modules }) => modules.date.between(),
  plan: chaca.probability([
    { value: "free", chance: 0.6 },
    { value: "pro", chance: 0.3 },
    { value: "team", chance: 0.1 },
  ]),
  tags: chaca.pick({ values: ["a", "b", "c", "d", "e"], count: 2 }),
  color: chaca.enum(["red", "green", "blue"]),
  phones: {
    type: ({ modules }) => modules.phone.number(),
    isArray: { min: 0, max: 3 },
  },
});

const post = chaca.schema({
  id: chaca.key(({ modules }) => modules.id.nanoid()),
  author: chaca.ref("User.id"),
  title: ({ modules }) => modules.lorem.words({ count: 3 }),
  likes: ({ modules }) => modules.datatype.int({ min: 0, max: 500 }),
});

/**
 * P-6: a seed only promises the same data within the same version of `chaca`.
 * This file pins what seed 42 gives today, so a change that moves the sequence
 * (a module that draws one more number, a new purpose of a sub-stream, another
 * derivation) fails here instead of reaching a user's fixtures unannounced.
 *
 * If the change is intended: regenerate with
 * `npx vitest run test/library/seed/sequence-regression.test.ts -u`, review the
 * diff of `reference/seed-42.json`, and add it to the CHANGELOG as a breaking
 * change of reproducibility.
 */
describe("Sequence of a published seed", () => {
  it("seed 42 gives the reference dataset", async () => {
    const dataset = chaca.dataset([
      { name: "User", documents: 8, schema: user },
      { name: "Post", documents: 12, schema: post },
    ]);

    const data = await dataset.generate({ seed: 42 });

    await expect(`${JSON.stringify(data, null, 2)}\n`).toMatchFileSnapshot(
      "./reference/seed-42.json",
    );
  });
});
