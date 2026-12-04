import { DatasetStore } from "../../../dataset-store/dataset-store";
import { ChacaModules } from "../../../../modules";

export interface PickFieldProps<V = any> {
  values: V[];
  count: PickCount;
}

export type PickCount = number | PickCountLimits | PickCountFunction;

export type PickCountLimits = { min?: number; max?: number };

export type PickCountFunction = (
  props: PickCountFunctionProps,
) => number | PickCountLimits | Promise<number | PickCountLimits>;

export type PickCountFunctionProps<C = any> = {
  /** Current schema document fields */
  currentFields: C;
  /** Store to interact with all dataset schemas */
  store: DatasetStore;
  /**
   * Modules drawing from the seed of the generation in course. Use them instead
   * of the global `modules` after an `await`, where the global ones are no
   * longer seeded.
   */
  modules: ChacaModules;
};

export class PickField<V = any> {
  constructor(readonly values: PickFieldProps<V>) {}
}
