import { Options } from "yargs";
import { SeedValidator } from "../../core/random/seed-validator";

export interface CommonProps {
  count: number;
  filename: string;
  output: string;
  config: string;
  zip: boolean;
  seed: number | undefined;
}

const config: Options = {
  alias: "c",
  describe: "Schemas configuration file location",
  demandOption: true,
  type: "string",
};

const count: Options = {
  describe: "Count of documents to generate. Default `50`",
  type: "number",
  default: 50,
};

const filename: Options = {
  alias: "n",
  describe: "Output filename. Default `data`",
  default: "data",
};

const output: Options = {
  describe: "Output file location. Default `project location`",
  default: "",
  alias: "o",
};

const zip: Options = {
  boolean: true,
  default: false,
  describe: "The generated files are stored in a zip file. Default `false`",
};

const seed: Options = {
  alias: "s",
  describe:
    "Integer that makes the generated data reproducible: the same seed gives the same files. Default `none` (random)",
  type: "number",
  // `--seed` without a value is an error, not a silent run without seed
  requiresArg: true,
  // yargs reports a coercion error as a plain message, without a stack trace
  coerce: (seed: number | undefined): number | undefined => {
    if (seed !== undefined) {
      const validator = new SeedValidator();

      validator.execute({ seed: seed });
    }

    return seed;
  },
};

export const common = {
  config: config,
  count: count,
  filename: filename,
  output: output,
  zip: zip,
  seed: seed,
};
