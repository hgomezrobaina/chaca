import { describe, expect, it } from "vitest";
import { chaca } from "../../../src";

/** Two independent samples of N draws have a correlation of about 1/sqrt(N) = 0.014. 0.06 is more than four deviations. */
const SAMPLES = 5000;
const CORRELATION_TOLERANCE = 0.06;

function correlation(x: number[], y: number[]): number {
  const mean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const mx = mean(x);
  const my = mean(y);
  let covariance = 0;
  let vx = 0;
  let vy = 0;

  for (let i = 0; i < x.length; i++) {
    covariance += (x[i] - mx) * (y[i] - my);
    vx += (x[i] - mx) ** 2;
    vy += (y[i] - my) ** 2;
  }

  return covariance / Math.sqrt(vx * vy);
}

describe("Independence of the sub-streams", () => {
  it("E2E-15: two fields of the same root show no correlation", async () => {
    const schema = chaca.schema({
      x: ({ modules }) =>
        modules.datatype.float({ min: 0, max: 1, precision: 6 }),
      y: ({ modules }) =>
        modules.datatype.float({ min: 0, max: 1, precision: 6 }),
    });

    const rows = await schema.array(SAMPLES, { seed: 123 });
    const r = correlation(
      rows.map((row) => row.x),
      rows.map((row) => row.y),
    );

    expect(Math.abs(r)).toBeLessThan(CORRELATION_TOLERANCE);
  });

  it("E2E-15: the same field in two schemas shows no correlation", async () => {
    const left = chaca.schema({
      x: ({ modules }) =>
        modules.datatype.float({ min: 0, max: 1, precision: 6 }),
    });
    const right = chaca.schema({
      x: ({ modules }) =>
        modules.datatype.float({ min: 0, max: 1, precision: 6 }),
    });

    const data = await chaca
      .dataset([
        { name: "Left", documents: SAMPLES, schema: left },
        { name: "Right", documents: SAMPLES, schema: right },
      ])
      .generate({ seed: 123 });
    const r = correlation(
      (data.Left as { x: number }[]).map((row) => row.x),
      (data.Right as { x: number }[]).map((row) => row.x),
    );

    expect(Math.abs(r)).toBeLessThan(CORRELATION_TOLERANCE);
  });
});
