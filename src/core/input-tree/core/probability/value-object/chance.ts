import { WrongProbabilityFieldDefinitionError } from "../../../../../errors";
import { DatasetStore } from "../../../../dataset-store/dataset-store";
import {
  ChanceFunction,
  Chance as IChance,
} from "../../../../fields/core/probability/probability-field";
import { DocumentTree } from "../../../../result-tree/classes/document/document-tree";
import { FieldCall } from "../../../../random/field-call";

interface Props {
  value: IChance;
  route: string;
  /** Runs a chance function on the field's value stream */
  fieldCall: FieldCall;
}

interface ProbabilityProps {
  value: number;
  route: string;
}

interface FunctionProps {
  func: ChanceFunction;
  route: string;
  fieldCall: FieldCall;
}

interface ValueProps {
  store: DatasetStore;
  currentDocument: DocumentTree;
}

export abstract class Chance {
  static create({ value, route, fieldCall }: Props): Chance {
    let type: Chance;

    if (typeof value === "number") {
      type = new ProbabilityChance({ value: value, route: route });
    } else if (typeof value === "function") {
      type = new FunctionChance({
        func: value,
        route: route,
        fieldCall: fieldCall,
      });
    } else {
      throw new WrongProbabilityFieldDefinitionError(
        route,
        `The 'chance' parameter must be a number between 0 and 1 or a function that returns a value in that range`,
      );
    }

    return type;
  }

  abstract value(props: ValueProps): Promise<number>;
}

export class ProbabilityChance extends Chance {
  private readonly prob: number;

  constructor({ value, route }: ProbabilityProps) {
    super();

    let save: number;

    if (value <= 1 && value >= 0) {
      save = value;
    } else {
      throw new WrongProbabilityFieldDefinitionError(
        route,
        `The probability that a value is chosen must be a number between 0 and 1.`,
      );
    }

    this.prob = save;
  }

  value(): Promise<number> {
    return new Promise((resolve) => resolve(this.prob));
  }
}

export class FunctionChance extends Chance {
  private readonly route: string;
  private readonly func: ChanceFunction;
  private readonly fieldCall: FieldCall;

  constructor({ func, route, fieldCall }: FunctionProps) {
    super();

    this.func = func;
    this.route = route;
    this.fieldCall = fieldCall;
  }

  async value({ currentDocument, store }: ValueProps): Promise<number> {
    const result = await this.fieldCall.execute({
      call: (modules) => {
        return this.func({
          store: store,
          currentFields: currentDocument.getDocumentObject(),
          modules: modules,
        });
      },
    });

    let type: Chance;
    if (typeof result === "number") {
      type = new ProbabilityChance({ value: result, route: this.route });
    } else {
      throw new WrongProbabilityFieldDefinitionError(
        this.route,
        `The chance function must return a number that indicate the value probability.`,
      );
    }

    return type.value({ currentDocument: currentDocument, store: store });
  }
}
