import { ChacaModules } from "../../modules";
import { DatasetSchema } from "../dataset-resolver/interfaces/dataset-schema";
import { DatasetResolver } from "../dataset-resolver/dataset-resolver";
import { ExportResolver } from "../export/resolvers/export/export";
import {
  CliExportable,
  DumpConfig,
  FileConfig,
} from "../export/interfaces/export";
import { ChacaUtils } from "../utils";
import { RandomBinding } from "../random/random-binding";
import { GeneratorFilter } from "../export/resolvers/generator-filter/generator-filter";
import { DumpResolver } from "../export/resolvers/dump/dump";
import { DumpFile } from "../export/generators/generator/generator";
import { FileWriter } from "../export/writers/file-writer";
import { SeedResolver } from "../random/seed-resolver";
import { GenerateConfig } from "../random/interfaces/seed";
import { UnavailableFileWriter } from "../export/writers/unavailable/unavailable-file-writer";

interface ResolveSeedProps {
  seed: number | undefined;
}

export class Dataset<K = any> implements CliExportable {
  constructor(
    private readonly schemas: DatasetSchema[],
    private readonly utils: ChacaUtils,
    private readonly binding: RandomBinding,
    private readonly modules: ChacaModules,
    private readonly fileWriter: FileWriter = new UnavailableFileWriter(),
    private readonly seed: number | null = null,
  ) {}

  /**
   * Generates and serializes dataset data as a specific file format
   *
   * @param props.filename name for the file
   * @param props.format file extension (`'java'` | `'csv'` | `'typescript'` | `'json'` | `'javascript'` | `'yaml'` | `'postgresql'` | `'sqlite'` | `'mysql'` | `'python'`)
   * @param config.verbose show log in console progretion
   * @param config.seed integer that makes the generated data reproducible
   */
  transform(props: DumpConfig): Promise<DumpFile[]> {
    const filter = new GeneratorFilter(this.utils);
    const resolver = new DumpResolver(
      this.utils,
      this.binding,
      this.modules,
      filter,
      {
        ...props,
        seed: this.resolveSeed({ seed: props.seed }) ?? undefined,
      },
    );

    return resolver.relational(this.schemas);
  }

  /**
   * Generate and export data from relational schemas
   * @param schemas Array with the schemas config
   * @param config.filename file name
   * @param config.location location of the file
   * @param config.format file extension (`'java'` | `'csv'` | `'typescript'` | `'json'` | `'javascript'` | `'yaml'` | `'postgresql'` | `'sqlite'` | `'mysql'` | `'python'`)
   * @param config.verbose show log in console progretion
   * @param config.seed integer that makes the generated data reproducible
   */
  async export(config: FileConfig): Promise<string[]> {
    const filter = new GeneratorFilter(this.utils);
    const resolver = new ExportResolver(
      this.utils,
      this.binding,
      this.modules,
      filter,
      this.fileWriter,
      { ...config, seed: this.resolveSeed({ seed: config.seed }) ?? undefined },
    );
    const routes = await resolver.relational(this.schemas);

    return routes;
  }

  /**
   * Adapts the CLI's uniform export call to the dataset `export` signature.
   * The document count is defined per schema, so it is ignored here.
   * @internal
   */
  exportFromCli(_documents: number, config: FileConfig): Promise<string[]> {
    return this.export(config);
  }

  /**
   * Generates the dataset data through the defined schemas
   *
   * @param config.seed integer that makes the result reproducible: the same seed, schemas and counts give the same dataset, relations included
   *
   * @example
   * await dataset.generate() // a different dataset every time
   * await dataset.generate({ seed: 42 }) // always the same dataset
   *
   * @returns Promise<K>
   */
  async generate(config?: GenerateConfig): Promise<K> {
    const resolver = new DatasetResolver<K>(
      this.utils,
      this.binding,
      this.modules,
      {
        schemas: this.schemas,
        verbose: false,
        seed: this.resolveSeed({ seed: config?.seed }),
        singleSchema: false,
      },
    );

    return await resolver.resolve();
  }

  private resolveSeed({ seed }: ResolveSeedProps): number | null {
    const seedResolver = new SeedResolver();

    return seedResolver.execute({ seed: seed, fallback: this.seed });
  }
}
