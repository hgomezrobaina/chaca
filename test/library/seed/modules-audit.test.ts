import { describe, expect, it } from "vitest";
import { chaca } from "../../../src";

/** Modules that read the clock: their limit is documented (the reference instant), not a leak of the seed. */
const CLOCK_MODULES = ["date"];

/** `ulid` and `cuid` embed the current time unless a `refDate` is given (HU-4 · c6, P-16); `seeded-id.test.ts` covers them. */
const CLOCK_METHODS = ["id.ulid", "id.cuid"];

type Callable = (...args: unknown[]) => unknown;
type ModuleMap = Record<string, Record<string, Callable>>;

function moduleMethods(): { module: string; method: string }[] {
  const modules = chaca.modules as unknown as ModuleMap;
  const methods: { module: string; method: string }[] = [];

  for (const name of Object.keys(modules)) {
    const instance = modules[name];

    if (
      typeof instance !== "object" ||
      !instance.constructor.name.endsWith("Module") ||
      CLOCK_MODULES.includes(name)
    ) {
      continue;
    }

    const prototype = Object.getPrototypeOf(instance);

    for (const method of Object.getOwnPropertyNames(prototype)) {
      const descriptor = Object.getOwnPropertyDescriptor(prototype, method);

      if (
        method !== "constructor" &&
        typeof descriptor?.value === "function" &&
        !CLOCK_METHODS.includes(`${name}.${method}`)
      ) {
        methods.push({ module: name, method: method });
      }
    }
  }

  return methods;
}

function call(
  seed: number,
  target: { module: string; method: string },
): string {
  const modules = chaca.seeded({ seed: seed }).modules as unknown as ModuleMap;

  try {
    return JSON.stringify(modules[target.module][target.method]());
  } catch (error) {
    return `error: ${(error as Error).message}`;
  }
}

describe("Every module draws only from the seed", () => {
  const targets = moduleMethods();

  it("E2E-8: the audit covers a meaningful number of methods", () => {
    expect(targets.length).toBeGreaterThan(100);
  });

  it.each(
    targets.map((target) => [`${target.module}.${target.method}`, target]),
  )("E2E-8: %s repeats with the same seed", (_name, target) => {
    const first = call(21, target as { module: string; method: string });
    const second = call(21, target as { module: string; method: string });

    expect(second).toBe(first);
  });
});
