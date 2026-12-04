import fs from "fs";
import path from "path";
import { exec } from "shelljs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const FORMATS = [
  "json",
  "csv",
  "yaml",
  "js",
  "java",
  "ts",
  "postgresql",
  "sqlite",
  "mysql",
  "python",
];
const CONFIG = "test/cli/seed/config.js";
const ROOT = path.join("data", "cli", "seed");

function run(format: string, flags: string) {
  return exec(
    `node ./dist/bin/chaca.js ${format} --config ${CONFIG} --filename out ${flags}`,
    { silent: true },
  );
}

function filesIn(folder: string): Record<string, string> {
  const files: Record<string, string> = {};

  for (const name of fs.readdirSync(folder).sort()) {
    files[name] = fs.readFileSync(path.join(folder, name), "utf-8");
  }

  return files;
}

describe("CLI --seed", () => {
  beforeAll(() => {
    fs.rmSync(ROOT, { recursive: true, force: true });
  });

  afterAll(() => {
    fs.rmSync(ROOT, { recursive: true, force: true });
  });

  it.each(FORMATS)(
    "E2E-24: two exports with the same --seed are identical in %s",
    (format) => {
      const first = run(format, `--seed 42 --output ${ROOT}/${format}-1`);
      const second = run(format, `--seed 42 --output ${ROOT}/${format}-2`);

      expect(first.code).toBe(0);
      expect(second.code).toBe(0);
      expect(filesIn(`${ROOT}/${format}-2`)).toStrictEqual(
        filesIn(`${ROOT}/${format}-1`),
      );
    },
  );

  it("E2E-24: a different --seed changes the files", () => {
    run("json", `--seed 1 --output ${ROOT}/other-1`);
    run("json", `--seed 2 --output ${ROOT}/other-2`);

    expect(filesIn(`${ROOT}/other-2`)).not.toStrictEqual(
      filesIn(`${ROOT}/other-1`),
    );
  });

  it("E2E-25: without --seed two exports differ, as before", () => {
    const first = run("json", `--output ${ROOT}/free-1`);
    const second = run("json", `--output ${ROOT}/free-2`);

    expect(first.code).toBe(0);
    expect(second.code).toBe(0);
    expect(filesIn(`${ROOT}/free-2`)).not.toStrictEqual(
      filesIn(`${ROOT}/free-1`),
    );
  });

  it("E2E-25: an invalid --seed ends with a message and no stack trace", () => {
    const result = run("json", `--seed abc --output ${ROOT}/invalid`);

    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain("seed");
    expect(result.stderr).not.toContain("    at ");

    const decimal = run("json", `--seed 1.5 --output ${ROOT}/invalid`);

    expect(decimal.code).not.toBe(0);
    expect(decimal.stderr).toContain("The seed must be a safe integer");
    expect(decimal.stderr).not.toContain("    at ");
  });

  it("E2E-25: --seed without a value fails instead of exporting without a seed", () => {
    const result = run("json", `--output ${ROOT}/no-value --seed`);

    expect(result.code).not.toBe(0);
    expect(result.stderr).toContain("seed");
    expect(result.stderr).not.toContain("    at ");
    expect(fs.existsSync(`${ROOT}/no-value`)).toBe(false);
  });

  it.each(FORMATS)("E2E-25: %s lists --seed in its help", (format) => {
    const result = exec(`node ./dist/bin/chaca.js ${format} --help`, {
      silent: true,
    });

    expect(result.stdout).toContain("--seed");
  });
});
