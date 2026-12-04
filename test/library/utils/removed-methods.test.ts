import { chaca } from "../../../src";
import { describe, expect, it } from "vitest";

describe("utils removed methods", () => {
  it("E2E-1: sumDateRange is not on chaca.utils nor on a seeded instance", () => {
    const seeded = chaca.seeded({ seed: 1 });

    expect("oneOfArray" in chaca.utils).toBe(true);
    expect("sumDateRange" in chaca.utils).toBe(false);
    expect("sumDateRange" in seeded.utils).toBe(false);
  });

  it("E2E-2: sumDateRange is not in the type of ChacaUtils", () => {
    const call = () => {
      // @ts-expect-error sumDateRange was removed in 3.0.1
      return chaca.utils.sumDateRange({
        date: new Date(),
        value: 1,
        range: "days",
      });
    };

    expect(call).toThrow(TypeError);
  });
});
