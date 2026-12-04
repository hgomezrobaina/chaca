import { describe, expect, it } from "vitest";
import { ChacaError, ChacaModules, ChacaUtils } from "../../../src";

/** Sources chosen so the acceptance test of each algorithm never passes. */
function modulesWith(value: number) {
  return new ChacaModules(new ChacaUtils({ next: () => value }));
}

describe("Rejection cap of the distributions", () => {
  it("E2E-22: normal throws a ChacaError that names it", () => {
    const modules = modulesWith(0.999999);

    expect(() => modules.distribution.normal()).toThrow(ChacaError);
    expect(() => modules.distribution.normal()).toThrow("'normal'");
  });

  it("E2E-22: logNormal throws a ChacaError that names it", () => {
    const modules = modulesWith(0.999999);

    expect(() => modules.distribution.logNormal()).toThrow(ChacaError);
    expect(() => modules.distribution.logNormal()).toThrow("'logNormal'");
  });

  it("E2E-22: poisson (PTRD) throws a ChacaError that names it", () => {
    const modules = modulesWith(0);

    expect(() => modules.distribution.poisson({ lambda: 50 })).toThrow(
      ChacaError,
    );
    expect(() => modules.distribution.poisson({ lambda: 50 })).toThrow(
      "'poisson'",
    );
  });

  it("E2E-22: binomial (BTPE) throws a ChacaError that names it", () => {
    const modules = modulesWith(0.99);
    const call = () =>
      modules.distribution.binomial({ trials: 1000, probability: 0.3 });

    expect(call).toThrow(ChacaError);
    expect(call).toThrow("'binomial'");
  });

  it("E2E-23: with a healthy source the cap is never reached", () => {
    const modules = new ChacaModules(new ChacaUtils());

    for (let i = 0; i < 3000; i++) {
      modules.distribution.normal();
      modules.distribution.logNormal();
      modules.distribution.poisson({ lambda: 80 });
      modules.distribution.binomial({ trials: 1000, probability: 0.3 });
    }

    expect(true).toBe(true);
  });
});
