import { afterEach, describe, expect, it, vi } from "vitest";
import { RandomBinding } from "../../../src/core/random/random-binding";
import { ChacaUtils } from "../../../src/core/utils";

describe("# RandomBinding", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("draws from the bound source", () => {
    const binding = new RandomBinding({ next: () => 0.25 });

    binding.bind({ next: () => 0.75 });

    expect(binding.next()).toBe(0.75);
  });

  it("returns to its fallback source after unbind", () => {
    const binding = new RandomBinding({ next: () => 0.25 });

    const previous = binding.bind({ next: () => 0.75 });
    binding.unbind(previous);

    expect(binding.next()).toBe(0.25);
  });

  it("restores the previous binding when bindings are nested", () => {
    const binding = new RandomBinding({ next: () => 0.25 });

    const outer = binding.bind({ next: () => 0.5 });
    const inner = binding.bind({ next: () => 0.75 });
    binding.unbind(inner);

    expect(binding.next()).toBe(0.5);

    binding.unbind(outer);

    expect(binding.next()).toBe(0.25);
  });

  it("unbind without a previous bind keeps using its fallback source", () => {
    const binding = new RandomBinding({ next: () => 0.25 });

    binding.unbind(null);

    expect(binding.next()).toBe(0.25);
  });

  it("makes the utils built over it draw from the bound source", () => {
    const binding = new RandomBinding({ next: () => 0.25 });
    const utils = new ChacaUtils(binding);

    binding.bind({ next: () => 0.75 });

    expect(utils.next()).toBe(0.75);
  });
});

describe("# ChacaUtils", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses Math.random when built without a source", () => {
    const spy = vi.spyOn(Math, "random").mockReturnValue(0.123);
    const utils = new ChacaUtils();

    const value = utils.next();

    expect(value).toBe(0.123);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("does not expose the binding methods", () => {
    const utils = new ChacaUtils();

    expect("bind" in utils).toBe(false);
    expect("unbind" in utils).toBe(false);
  });
});
