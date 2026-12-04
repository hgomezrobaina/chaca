import { describe, expect, it } from "vitest";
import { SubStreamKey } from "../../../src/core/random/sub-stream-key";
import { SubStreamPurpose } from "../../../src/core/random/sub-stream-purpose";
import { NodeRoute } from "../../../src/core/input-tree/core/node/value-object/route";

function keyOf(
  schema: string,
  route: string[],
  purpose = SubStreamPurpose.Value,
): SubStreamKey {
  return new SubStreamKey({
    schema: schema,
    route: new NodeRoute(route),
    purpose: purpose,
  });
}

describe("# SubStreamKey", () => {
  it("formats as schema, route and purpose", () => {
    const key = keyOf("users", ["address", "city"]);

    expect(key.toString()).toBe("users.address.city#value");
  });

  it("formats an empty route", () => {
    const key = keyOf("users", []);

    expect(key.toString()).toBe("users.#value");
  });

  it("is equal to a key with the same three parts", () => {
    const first = keyOf("users", ["address", "city"]);
    const second = keyOf("users", ["address", "city"]);

    expect(first.equals(second)).toBe(true);
  });

  it("is not equal when the schema changes", () => {
    const first = keyOf("users", ["name"]);
    const second = keyOf("orders", ["name"]);

    expect(first.equals(second)).toBe(false);
  });

  it("is not equal when the route changes", () => {
    const first = keyOf("users", ["address", "city"]);
    const second = keyOf("users", ["address", "country"]);

    expect(first.equals(second)).toBe(false);
  });

  it("is not equal when the purpose changes", () => {
    const first = keyOf("users", ["name"], SubStreamPurpose.Value);
    const second = keyOf("users", ["name"], SubStreamPurpose.PossibleNull);

    expect(first.equals(second)).toBe(false);
  });

  it("is not equal when one route is a prefix of the other", () => {
    const first = keyOf("users", ["address"]);
    const second = keyOf("users", ["address", "city"]);

    expect(first.equals(second)).toBe(false);
  });
});
