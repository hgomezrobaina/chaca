import { NodeRoute } from "../input-tree/core/node/value-object/route";
import { SubStreamPurpose } from "./sub-stream-purpose";

interface Props {
  schema: string;
  route: NodeRoute;
  purpose: SubStreamPurpose;
}

/**
 * Stable identity of a sub-stream: the schema name, the route of the field
 * inside that schema and the purpose. Never a position, so reordering schemas
 * or adding a field does not move the values of the ones that were already there.
 */
export class SubStreamKey {
  private readonly schema: string;
  private readonly route: NodeRoute;
  private readonly purpose: SubStreamPurpose;

  constructor({ schema, route, purpose }: Props) {
    this.schema = schema;
    this.route = route;
    this.purpose = purpose;
  }

  equals(other: SubStreamKey): boolean {
    const route = this.route.array();
    const otherRoute = other.route.array();

    return (
      this.schema === other.schema &&
      this.purpose === other.purpose &&
      route.length === otherRoute.length &&
      route.every((name, index) => {
        return name === otherRoute[index];
      })
    );
  }

  toString(): string {
    return `${this.schema}.${this.route.string()}#${this.purpose}`;
  }
}
