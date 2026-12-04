import { ExportResolver } from "../export/resolvers/export/export";
import { SchemaInput } from "./interfaces/schema";
import {
  CliExportable,
  DumpConfig,
  FileConfig,
} from "../export/interfaces/export";
import { SchemaResolver } from "../schema-resolver/schema-resolver";
import { ChacaUtils } from "../utils";
import { RandomBinding } from "../random/random-binding";
import { ChacaModules } from "../../modules";
import { GeneratorFilter } from "../export/resolvers/generator-filter/generator-filter";
import { DumpResolver } from "../export/resolvers/dump/dump";
import { DumpFile } from "../export/generators/generator/generator";
import { FileWriter } from "../export/writers/file-writer";
import { UnavailableFileWriter } from "../export/writers/unavailable/unavailable-file-writer";
import { DEFAULT_SCHEMA_NAME } from "./core/default-name";
import { SchemaCountExecutor } from "../schema-resolver/value-object/schema-count-executor";
import { SchemaCount } from "../schema-resolver/value-object/schema-count";
import { SeedResolver } from "../random/seed-resolver";
import { GenerateConfig } from "../random/interfaces/seed";

interface ResolveSeedProps {
  seed: number | undefined;
}

interface GenerateProps {
  count: number;
  seed: number | undefined;
}

export class Schema<K = any> implements CliExportable {
  constructor(
    readonly input: SchemaInput,
    private readonly utils: ChacaUtils,
    private readonly binding: RandomBinding,
    private readonly modules: ChacaModules,
    private readonly fileWriter: FileWriter = new UnavailableFileWriter(),
    private readonly seed: number | null = null,
  ) {}

  /**
   * Generates and serializes schema data as a specific file format
   *
   * @param documents number of documents that you want to create
   * @param props.filename name for the file
   * @param props.format file extension (`'java'` | `'csv'` | `'typescript'` | `'json'` | `'javascript'` | `'yaml'` | `'postgresql'` | `'sqlite'` | `'mysql'` | `'python'`)
   * @param props.seed integer that makes the generated data reproducible
   */
  async transform(documents: number, props: DumpConfig): Promise<DumpFile[]> {
    const filter = new GeneratorFilter(this.utils);
    const resolver = new DumpResolver(
      this.utils,
      this.binding,
      this.modules,
      filter,
      props,
    );

    const data = await this.generate({ count: documents, seed: props.seed });

    return resolver.data(data);
  }

  /**
   * Generate and export the schema documents
   * @param documents number of documents that you want to create
   * @param config.filename file name
   * @param config.location location of the file
   * @param config.format file extension (`'java'` | `'csv'` | `'typescript'` | `'json'` | `'javascript'` | `'yaml'` | `'postgresql'` | `'sqlite'` | `'mysql'` | `'python'`)
   * @param config.seed integer that makes the generated data reproducible
   *
   * @returns Promise<string[]>
   */
  async export(documents: number, config: FileConfig): Promise<string[]> {
    const filter = new GeneratorFilter(this.utils);
    const resolver = new ExportResolver(
      this.utils,
      this.binding,
      this.modules,
      filter,
      this.fileWriter,
      { ...config, seed: this.resolveSeed({ seed: config.seed }) ?? undefined },
    );

    const routes = await resolver.single({
      name: config.filename,
      documents: documents,
      schema: this,
    });

    return routes;
  }

  /**
   * Adapts the CLI's uniform export call to the schema `export` signature.
   * @internal
   */
  exportFromCli(documents: number, config: FileConfig): Promise<string[]> {
    return this.export(documents, config);
  }

  /**
   * Generate a schema document
   *
   * @param config.seed integer that makes the result reproducible: the same seed and schema give the same document
   *
   * @example
   * await schema.object() // a different document every time
   * await schema.object({ seed: 42 }) // always the same document
   *
   * @returns Promise<K>
   */
  async object(config?: GenerateConfig): Promise<K> {
    const result = await this.array(1, config);

    return result[0];
  }

  /**
   * Generate an array of schema documents
   * @param countDocuments number of documents that you want to create
   * @param config.seed integer that makes the result reproducible: the same seed, schema and count give the same documents
   *
   * @example
   * await schema.array(10) // different documents every time
   * await schema.array(10, { seed: 42 }) // always the same 10 documents
   *
   * @returns Promise<K[]>
   */
  array(countDocuments: number, config?: GenerateConfig): Promise<K[]> {
    return this.generate({ count: countDocuments, seed: config?.seed });
  }

  private generate({
    count: countDocuments,
    seed,
  }: GenerateProps): Promise<K[]> {
    const name = DEFAULT_SCHEMA_NAME;

    const schemaToResolve = new SchemaResolver<K>(
      this.utils,
      this.binding,
      this.modules,
      {
        name: name,
        input: this.input,
        count: new SchemaCount({
          name: name,
          singleSchema: true,
        }),
        countExecutor: SchemaCountExecutor.create({
          value: countDocuments,
          singleSchema: true,
          name: name,
        }),
        schemaIndex: 0,
        consoleVerbose: false,
        seed: this.resolveSeed({ seed: seed }),
        streamName: name,
      },
    );

    return schemaToResolve.resolve();
  }

  private resolveSeed({ seed }: ResolveSeedProps): number | null {
    const seedResolver = new SeedResolver();

    return seedResolver.execute({ seed: seed, fallback: this.seed });
  }
}
