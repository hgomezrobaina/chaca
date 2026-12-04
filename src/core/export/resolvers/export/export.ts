import { RandomBinding } from "../../../random/random-binding";
import { FileConfig } from "../../interfaces/export";
import { DatasetSchema } from "../../../dataset-resolver/interfaces/dataset-schema";
import { DatasetResolver } from "../../../dataset-resolver/dataset-resolver";
import { FileName } from "../../value-object/name";
import { Location } from "../../value-object/location";
import { FileFormat } from "../../value-object/format";
import { Verbose } from "../../value-object/verbose";
import { ChacaUtils } from "../../../utils";
import { ChacaModules } from "../../../../modules";
import { SeedResolver } from "../../../random/seed-resolver";
import { GeneratorFilter } from "../generator-filter/generator-filter";
import { FileWriter } from "../../writers/file-writer";
import { Filename } from "../../generators/file-creator/filename";

interface WriteProps {
  schemas: DatasetSchema[];
  singleSchema: boolean;
}

export class ExportResolver {
  private readonly format: FileFormat;
  private readonly filename: FileName;
  private readonly location: Location;
  private readonly verbose: Verbose;
  private readonly seed: number | null;

  constructor(
    private readonly utils: ChacaUtils,
    private readonly binding: RandomBinding,
    private readonly modules: ChacaModules,
    private readonly filter: GeneratorFilter,
    private readonly writer: FileWriter,
    config: FileConfig,
  ) {
    this.filename = new FileName(config.filename);
    this.format = new FileFormat(config.format);
    this.location = new Location(config.location);
    this.verbose = new Verbose(config.verbose);

    const seedResolver = new SeedResolver();
    this.seed = seedResolver.execute({
      seed: config.seed,
      fallback: null,
    });
  }

  data(data: any): Promise<string[]> {
    const gen = this.filter.execute(this.format.value());

    const files = gen.dump({
      data: data,
      filename: new Filename(this.filename.value()),
    });

    return this.writer.write({
      files: files,
      ext: gen.ext,
      zip: gen.zip,
      location: this.location.value(),
      filename: this.filename.value(),
    });
  }

  relational(schemas: DatasetSchema[]): Promise<string[]> {
    return this.write({ schemas: schemas, singleSchema: false });
  }

  /**
   * Exports one schema on its own. Its file is named after `schema.name`, but
   * its seeded sub-streams use the default schema name, so a seed gives the
   * same documents as `schema.array` whatever the file is called.
   */
  single(schema: DatasetSchema): Promise<string[]> {
    return this.write({ schemas: [schema], singleSchema: true });
  }

  private async write({
    schemas,
    singleSchema,
  }: WriteProps): Promise<string[]> {
    const gen = this.filter.execute(this.format.value());

    const resolver = new DatasetResolver(
      this.utils,
      this.binding,
      this.modules,
      {
        schemas: schemas,
        verbose: this.verbose.value(),
        seed: this.seed,
        singleSchema: singleSchema,
      },
    );

    const files = await gen.dumpRelational({
      resolver: resolver,
      filename: new Filename(this.filename.value()),
    });

    return this.writer.write({
      files: files,
      ext: gen.ext,
      zip: gen.zip,
      location: this.location.value(),
      filename: this.filename.value(),
    });
  }
}
