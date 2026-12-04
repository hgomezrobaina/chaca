import {
  chaca,
  ChacaError,
  ChacaModules,
  ChacaUtils,
  modules,
} from "../../../src";
import { describe, expect, it } from "vitest";

const VALUES_LIMIT = 1000;

describe("date.between", () => {
  const initDate = new Date(2000, 1, 10);
  const finishDate = new Date(2020, 2, 30);

  it("without arguments. should return a date", () => {
    const value = modules.date.between();

    expect(value).instanceOf(Date);
  });

  it("from = initDate & to = finishDate", () => {
    for (let index = 0; index < VALUES_LIMIT; index++) {
      const value = modules.date.between({ from: initDate, to: finishDate });

      expect(value.getTime()).toBeGreaterThanOrEqual(initDate.getTime());
      expect(value.getTime()).toBeLessThanOrEqual(finishDate.getTime());
    }
  });

  it("from = finishDate & to = initDate. should throw an error", () => {
    expect(() => {
      modules.date.between({ from: finishDate, to: initDate });
    }).toThrow(ChacaError);
  });

  it("from = initDate. should return a Date greater than initDate", () => {
    for (let index = 0; index < VALUES_LIMIT; index++) {
      const value = modules.date.between({ from: initDate });

      expect(initDate.getTime()).toBeLessThanOrEqual(value.getTime());
    }
  });

  it("to = finishDate. should return a Date less than finishDate", () => {
    for (let index = 0; index < VALUES_LIMIT; index++) {
      const value = modules.date.between({ to: finishDate });

      expect(value.getTime()).toBeLessThanOrEqual(finishDate.getTime());
    }
  });

  describe("bounds as text (P-26)", () => {
    const FROM = "2020-01-01T00:00:00.000Z";
    const TO = "2024-01-01T00:00:00.000Z";

    it("from and to as text. should return a date between them", () => {
      for (let index = 0; index < VALUES_LIMIT; index++) {
        const value = modules.date.between({ from: FROM, to: TO });

        expect(value.getTime()).toBeGreaterThanOrEqual(Date.parse(FROM));
        expect(value.getTime()).toBeLessThanOrEqual(Date.parse(TO));
      }
    });

    it("from as text. should return a date after it", () => {
      for (let index = 0; index < VALUES_LIMIT; index++) {
        const value = modules.date.between({ from: FROM });

        expect(value.getTime()).toBeGreaterThanOrEqual(Date.parse(FROM));
      }
    });

    it("to as text. should return a date before it", () => {
      for (let index = 0; index < VALUES_LIMIT; index++) {
        const value = modules.date.between({ to: TO });

        expect(value.getTime()).toBeLessThanOrEqual(Date.parse(TO));
      }
    });

    it("from after to, as text. should throw an error", () => {
      expect(() => {
        modules.date.between({ from: TO, to: FROM });
      }).toThrow(ChacaError);
    });

    it("a bound that is not a date. should throw a ChacaError that names it", () => {
      expect(() => {
        modules.date.between({ from: "not a date", to: TO });
      }).toThrow("'from'");
      expect(() => {
        modules.date.between({ from: FROM, to: "not a date" });
      }).toThrow("'to'");
    });

    it("text and Date bounds for the same instants give the same value with the same seed", () => {
      const fromText = chaca
        .seeded({ seed: 3 })
        .modules.date.between({ from: FROM, to: TO });
      const fromDate = chaca
        .seeded({ seed: 3 })
        .modules.date.between({ from: new Date(FROM), to: new Date(TO) });

      expect(fromText).toStrictEqual(fromDate);
    });
  });

  it("without arguments. the random range starts at a UTC midnight, whatever the time zone", () => {
    // The start of the range is `Date.UTC(year, month, day)`, so with a source
    // that always gives 0 the date is exactly that midnight in UTC.
    const zero = new ChacaModules(new ChacaUtils({ next: () => 0 }));

    const value = zero.date.between();

    expect(value.toISOString()).toBe("1900-01-01T00:00:00.000Z");
  });
});
