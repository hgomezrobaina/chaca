import { ChacaModules } from "../../../../modules";
import { DatasetStore } from "../../../dataset-store/dataset-store";

export type CustomFieldProps<C = any> = {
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

/**
 * Function that returns a value depending on the state of the current document and the dataset
 */
export type CustomField<C = any, R = any> = (
  args: CustomFieldProps<C>,
) => R | Promise<R>;
