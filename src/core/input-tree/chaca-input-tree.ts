import { ChacaError } from "../../errors";
import { ResolverObject } from "../schema/interfaces/schema";
import {
  CustomFieldResolver,
  EnumFieldResolver,
  KeyFieldResolver,
  MixedFieldResolver,
  ProbabilityFieldResolver,
  RefFieldResolver,
  SequenceFieldResolver,
} from "../resolvers/core";
import { Schema } from "../schema/schema";
import {
  InputTreeNode,
  CustomValueNode,
  EnumValueNode,
  KeyValueNode,
  MixedValueNode,
  PickValueNode,
  ProbabilityValueNode,
  RefValueNode,
  SequenceValueNode,
  SequentialValueNode,
} from "./core";
import { SequentialFieldResolver } from "../resolvers/core/sequential/sequential-resolver";
import { SchemaStore } from "../schema-store/schema-store";
import { PickFieldResolver } from "../resolvers/core/pick/pick-resolver";
import { PossibleNullMapper } from "./core/map/possible-null";
import { NotNull } from "./core/possible-null/possible-null";
import { IsArrayMapper } from "./core/map/is-array";
import { SubStreams } from "../random/sub-streams";
import { SubStreamPurpose } from "../random/sub-stream-purpose";
import { NotArray } from "./core/is-array/is-array";
import { Count } from "./core/pick/value-object/count";
import { Values } from "./core/pick/value-object/values";
import { ChancesArray } from "./core/probability/value-object/chances-array";
import { Step } from "./core/sequence/value-object/step";
import { StartsWith } from "./core/sequence/value-object/starts-with";
import { ResolverValidator } from "./core/validators/resolver";
import { NodeRoute } from "./core/node/value-object/route";
import { SchemaToResolve } from "../schema-resolver/value-object/schema-input";
import { SchemaCount } from "../schema-resolver/value-object/schema-count";

interface Props {
  name: string;
  schemaToResolve: SchemaToResolve;
  schemasStore: SchemaStore;
  count: SchemaCount;
}

interface CreateNodeProps {
  actualRoute: NodeRoute;
  object: ResolverObject;
}

interface CreateSubNodesProps {
  actualRoute: NodeRoute;
  parentNode: MixedValueNode;
  schema: Schema;
}

export class ChacaInputTree {
  private nodes: InputTreeNode[];
  private schemasStore: SchemaStore;
  private name: string;
  private count: SchemaCount;

  // ref nodes
  private refToResolve: RefValueNode[];

  private readonly resolverValidator: ResolverValidator;

  constructor(
    private readonly streams: SubStreams,
    { name, schemaToResolve, schemasStore, count }: Props,
  ) {
    this.resolverValidator = new ResolverValidator();

    this.schemasStore = schemasStore;
    this.name = name;
    this.count = count;

    this.refToResolve = [];
    this.nodes = [];

    for (const [key, obj] of Object.entries<ResolverObject>(
      schemaToResolve.value(),
    )) {
      const route = new NodeRoute([this.name, key]);

      const newNode = this.createNodeByType({
        actualRoute: route,
        object: obj,
      });

      this.insertNode(newNode);
    }
  }

  getRefNodes(): RefValueNode[] {
    return this.refToResolve;
  }

  getFields() {
    return this.nodes;
  }

  private createNodeByType({
    actualRoute,
    object,
  }: CreateNodeProps): InputTreeNode {
    let returnNode: InputTreeNode;

    this.resolverValidator.execute({
      route: actualRoute.string(),
      config: object,
    });

    const nullMapper = new PossibleNullMapper(
      this.streams.utilsFor({
        route: actualRoute,
        purpose: SubStreamPurpose.PossibleNull,
      }),
      this.streams.callFor({
        route: actualRoute,
        purpose: SubStreamPurpose.PossibleNull,
      }),
    );
    const arrayMapper = new IsArrayMapper(
      this.streams.datatypeFor({
        route: actualRoute,
        purpose: SubStreamPurpose.IsArray,
      }),
      this.streams.callFor({
        route: actualRoute,
        purpose: SubStreamPurpose.IsArray,
      }),
    );

    const possibleNull = nullMapper.execute({
      route: actualRoute.string(),
      value: object.possibleNull,
      countDocs: this.count,
    });

    const isArray = arrayMapper.execute({
      route: actualRoute.string(),
      value: object.isArray,
    });

    if (object.type instanceof CustomFieldResolver) {
      returnNode = new CustomValueNode(
        actualRoute,
        isArray,
        possibleNull,
        object.type.fun,
        this.streams.callFor({
          route: actualRoute,
          purpose: SubStreamPurpose.Value,
        }),
      );
    } else if (object.type instanceof PickFieldResolver) {
      const values = new Values({
        route: actualRoute.string(),
        values: object.type.values.values,
      });

      const valueDatatype = this.streams.datatypeFor({
        route: actualRoute,
        purpose: SubStreamPurpose.Value,
      });

      const count = Count.create(valueDatatype, {
        count: object.type.values.count,
        options: values,
        route: actualRoute.string(),
        fieldCall: this.streams.callFor({
          route: actualRoute,
          purpose: SubStreamPurpose.Value,
        }),
      });

      returnNode = new PickValueNode(
        valueDatatype,
        actualRoute,
        isArray,
        possibleNull,
        count,
        values,
      );
    } else if (object.type instanceof ProbabilityFieldResolver) {
      const valueUtils = this.streams.utilsFor({
        route: actualRoute,
        purpose: SubStreamPurpose.Value,
      });

      const options = new ChancesArray(
        valueUtils,
        this.streams.callFor({
          route: actualRoute,
          purpose: SubStreamPurpose.Value,
        }),
        {
          options: object.type.values,
          route: actualRoute.string(),
        },
      );

      returnNode = new ProbabilityValueNode(
        actualRoute,
        isArray,
        possibleNull,
        options,
      );
    } else if (object.type instanceof EnumFieldResolver) {
      const valueUtils = this.streams.utilsFor({
        route: actualRoute,
        purpose: SubStreamPurpose.Value,
      });

      returnNode = new EnumValueNode(
        valueUtils,
        actualRoute,
        isArray,
        possibleNull,
        object.type.array,
      );
    } else if (object.type instanceof MixedFieldResolver) {
      const node = new MixedValueNode(actualRoute, isArray, possibleNull);

      this.createSubNodes({
        actualRoute: actualRoute,
        parentNode: node,
        schema: object.type.schema,
      });

      returnNode = node;
    } else if (object.type instanceof RefFieldResolver) {
      const refUtils = this.streams.utilsFor({
        route: actualRoute,
        purpose: SubStreamPurpose.Ref,
      });

      const newRefNode = new RefValueNode(
        refUtils,
        this.streams.callFor({
          route: actualRoute,
          purpose: SubStreamPurpose.Ref,
        }),
        actualRoute,
        isArray,
        possibleNull,
        object.type.refField,
        this.schemasStore,
      );

      // añadir a lo ref fields del tree
      this.refToResolve.push(newRefNode);

      returnNode = newRefNode;
    } else if (object.type instanceof SequentialFieldResolver) {
      returnNode = new SequentialValueNode(
        actualRoute,
        possibleNull,
        object.type.valuesArray,
        object.type.config,
      );
    } else if (object.type instanceof SequenceFieldResolver) {
      const step = new Step({
        route: actualRoute.string(),
        value: object.type.getConfig().step,
      });

      const startsWith = new StartsWith({
        value: object.type.getConfig().startsWith,
        route: actualRoute.string(),
      });

      returnNode = new SequenceValueNode(
        actualRoute,
        possibleNull,
        startsWith,
        step,
      );
    } else if (object.type instanceof KeyFieldResolver) {
      if (object.type.type instanceof SequenceFieldResolver) {
        const step = new Step({
          route: actualRoute.string(),
          value: object.type.type.getConfig().step,
        });

        const startsWith = new StartsWith({
          value: object.type.type.getConfig().startsWith,
          route: actualRoute.string(),
        });

        const schemaValueNode = new SequenceValueNode(
          actualRoute,
          new NotNull(),
          startsWith,
          step,
        );

        returnNode = new KeyValueNode(actualRoute, schemaValueNode);
      } else if (object.type.type instanceof CustomFieldResolver) {
        const customNode = new CustomValueNode(
          actualRoute,
          new NotArray(),
          new NotNull(),
          object.type.type.fun,
          this.streams.callFor({
            route: actualRoute,
            purpose: SubStreamPurpose.Value,
          }),
        );

        returnNode = new KeyValueNode(actualRoute, customNode);
      } else {
        const refUtils = this.streams.utilsFor({
          route: actualRoute,
          purpose: SubStreamPurpose.Ref,
        });

        const refValueNode = new RefValueNode(
          refUtils,
          this.streams.callFor({
            route: actualRoute,
            purpose: SubStreamPurpose.Ref,
          }),
          actualRoute,
          new NotArray(),
          new NotNull(),
          object.type.type.refField,
          this.schemasStore,
        );

        // añadir a lo ref fields del tree
        this.refToResolve.push(refValueNode);

        returnNode = new KeyValueNode(actualRoute, refValueNode);
      }
    } else {
      throw new ChacaError(
        `The field '${actualRoute.string()}' have an incorrect resolver`,
      );
    }

    return returnNode;
  }

  private createSubNodes({
    actualRoute,
    parentNode,
    schema,
  }: CreateSubNodesProps) {
    const object = new SchemaToResolve(actualRoute, schema.input);

    for (const [key, obj] of Object.entries<ResolverObject>(object.value())) {
      const fieldRoute = actualRoute.create(key);

      const newNode = this.createNodeByType({
        actualRoute: fieldRoute,
        object: obj,
      });

      parentNode.insertNode(newNode);
    }
  }

  insertNode(node: InputTreeNode) {
    this.nodes.push(node);
  }

  checkIfFieldExists(fieldTreeRoute: string[]): boolean {
    if (this.name === fieldTreeRoute[0]) {
      let exists = false;

      for (let i = 0; i < this.nodes.length && !exists; i++) {
        if (this.nodes[i].getName() === fieldTreeRoute[1]) {
          const routeWithoutFirstElement = fieldTreeRoute.slice(2);
          const found = this.nodes[i].checkIfFieldExists(
            routeWithoutFirstElement,
          );

          if (!found) {
            break;
          } else {
            exists = true;
          }
        }
      }

      return exists;
    } else {
      return false;
    }
  }

  searchRefNodes(): void {
    this.refToResolve.forEach((r) => r.searchSchemaRef());
  }

  getPossibleNullNodes(): InputTreeNode[] {
    const nodes = [] as InputTreeNode[];

    this.nodes.forEach((n) => {
      if (n.isPossibleNull()) {
        nodes.push(n);
      }

      if (n instanceof MixedValueNode) {
        const subNodes = n.getPossibleNullNodes();
        subNodes.forEach((s) => nodes.push(s));
      }
    });

    return nodes;
  }

  getKeyFields(): KeyValueNode[] {
    const keys = [] as KeyValueNode[];

    this.nodes.forEach((n) => {
      if (n instanceof KeyValueNode) {
        keys.push(n);
      } else if (n instanceof MixedValueNode) {
        const subKeys = n.getKeyFields();
        subKeys.forEach((k) => keys.push(k));
      }
    });

    return keys;
  }
}
