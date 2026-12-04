import { afterEach, describe, expect, it, vi } from "vitest";
import { validate, version } from "uuid";
import { isCuid } from "@paralleldrive/cuid2";
import { chaca, ChacaModules, ChacaUtils, modules } from "../../../src";

const REF_DATE = "2024-01-01T00:00:00.000Z";

function ids(seed: number) {
  const { id } = chaca.seeded({ seed: seed }).modules;

  return {
    uuid: id.uuid(),
    nanoid: id.nanoid(),
    ulid: id.ulid({ refDate: REF_DATE }),
    cuid: id.cuid({ refDate: REF_DATE }),
    mongodbId: id.mongodbId(),
  };
}

describe("Seeded ids", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("E2E-17: uuid, nanoid, ulid, cuid and mongodbId repeat with the same seed and change with another", () => {
    const first = ids(1);

    expect(ids(1)).toStrictEqual(first);

    const other = ids(2);

    expect(other.uuid).not.toBe(first.uuid);
    expect(other.nanoid).not.toBe(first.nanoid);
    expect(other.ulid).not.toBe(first.ulid);
    expect(other.cuid).not.toBe(first.cuid);
    expect(other.mongodbId).not.toBe(first.mongodbId);
  });

  it("E2E-17: cuid without refDate repeats with the same seed at the same instant and changes with another seed", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(REF_DATE));

    const first = chaca.seeded({ seed: 1 }).modules.id.cuid();
    const again = chaca.seeded({ seed: 1 }).modules.id.cuid();
    const other = chaca.seeded({ seed: 2 }).modules.id.cuid();

    expect(again).toBe(first);
    expect(other).not.toBe(first);
  });

  it("E2E-18: the seeded ids are still valid", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(REF_DATE));
    const { id } = chaca.seeded({ seed: 5 }).modules;

    const uuid = id.uuid();

    expect(validate(uuid)).toBe(true);
    expect(version(uuid)).toBe(4);
    expect(uuid[19]).toMatch(/[89ab]/);
    expect(id.ulid()).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
    expect(id.nanoid()).toMatch(/^[A-Za-z0-9_-]{20}$/);
    expect(id.nanoid({ length: 7 })).toMatch(/^[A-Za-z0-9_-]{7}$/);
    expect(isCuid(id.cuid())).toBe(true);
    expect(id.mongodbId()).toMatch(/^[0-9a-f]{24}$/);
  });

  it("E2E-19: ulid with a refDate is identical, timestamp included", () => {
    const first = chaca
      .seeded({ seed: 9 })
      .modules.id.ulid({ refDate: REF_DATE });
    const second = chaca
      .seeded({ seed: 9 })
      .modules.id.ulid({ refDate: new Date(REF_DATE) });

    expect(second).toBe(first);
  });

  it("E2E-19: ulid refDate sets the timestamp prefix", () => {
    const early = chaca
      .seeded({ seed: 9 })
      .modules.id.ulid({ refDate: "2020-01-01T00:00:00.000Z" });
    const late = chaca
      .seeded({ seed: 9 })
      .modules.id.ulid({ refDate: "2030-01-01T00:00:00.000Z" });

    expect(early.slice(0, 10) < late.slice(0, 10)).toBe(true);
    expect(early.slice(10)).toBe(late.slice(10));
  });

  it("E2E-19: cuid with a refDate is identical, as a string or as a Date", () => {
    const first = chaca
      .seeded({ seed: 4 })
      .modules.id.cuid({ refDate: REF_DATE });
    const second = chaca
      .seeded({ seed: 4 })
      .modules.id.cuid({ refDate: new Date(REF_DATE) });

    expect(second).toBe(first);
  });

  it("E2E-19: cuid with a refDate is the cuid of that instant", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(REF_DATE));
    const atInstant = chaca.seeded({ seed: 4 }).modules.id.cuid();

    vi.useRealTimers();
    const withRefDate = chaca
      .seeded({ seed: 4 })
      .modules.id.cuid({ refDate: REF_DATE });

    expect(withRefDate).toBe(atInstant);
  });

  it("E2E-19: another refDate gives another cuid with the same seed", () => {
    const first = chaca
      .seeded({ seed: 4 })
      .modules.id.cuid({ refDate: "2020-01-01T00:00:00.000Z" });
    const second = chaca
      .seeded({ seed: 4 })
      .modules.id.cuid({ refDate: "2030-01-01T00:00:00.000Z" });

    expect(second).not.toBe(first);
  });

  it("E2E-20: without refDate the ulid prefix varies and the random part does not", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-01-01T00:00:00.000Z"));
    const first = chaca.seeded({ seed: 3 }).modules.id.ulid();

    vi.setSystemTime(new Date("2025-06-01T00:00:00.000Z"));
    const second = chaca.seeded({ seed: 3 }).modules.id.ulid();

    expect(second.slice(10)).toBe(first.slice(10));
    expect(second.slice(0, 10)).not.toBe(first.slice(0, 10));
  });

  it("E2E-20: without refDate the cuid changes with the instant even with the same seed", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-01-01T00:00:00.000Z"));
    const first = chaca.seeded({ seed: 3 }).modules.id.cuid();

    vi.setSystemTime(new Date("2025-06-01T00:00:00.000Z"));
    const second = chaca.seeded({ seed: 3 }).modules.id.cuid();

    expect(second).not.toBe(first);
  });

  it("E2E-20: the first cuid draws from the stream as much as the next ones", () => {
    let draws = 0;
    const counted = new ChacaModules(
      new ChacaUtils({
        next: () => {
          draws++;

          return 0.5;
        },
      }),
    );

    const { id } = counted;
    const beforeFirst = draws;
    id.cuid();
    const first = draws - beforeFirst;
    id.cuid();
    const second = draws - beforeFirst - first;

    expect(first).toBe(second);
  });

  it("E2E-21: without a seed the ids differ between calls and stay valid", () => {
    const first = {
      uuid: modules.id.uuid(),
      nanoid: modules.id.nanoid(),
      ulid: modules.id.ulid(),
      cuid: modules.id.cuid(),
      mongodbId: modules.id.mongodbId(),
    };
    const second = {
      uuid: modules.id.uuid(),
      nanoid: modules.id.nanoid(),
      ulid: modules.id.ulid(),
      cuid: modules.id.cuid(),
      mongodbId: modules.id.mongodbId(),
    };

    expect(second.uuid).not.toBe(first.uuid);
    expect(second.nanoid).not.toBe(first.nanoid);
    expect(second.ulid).not.toBe(first.ulid);
    expect(second.cuid).not.toBe(first.cuid);
    expect(second.mongodbId).not.toBe(first.mongodbId);
    expect(validate(first.uuid)).toBe(true);
    expect(first.ulid).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
    expect(isCuid(first.cuid)).toBe(true);
  });
});
