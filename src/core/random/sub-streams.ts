import { ChacaModules } from "../../modules";
import { DatatypeModule } from "../../modules/datatype";
import { NodeRoute } from "../input-tree/core/node/value-object/route";
import { ChacaUtils } from "../utils";
import { FieldCall } from "./field-call";
import { RandomBinding } from "./random-binding";
import { SeededRandomSource } from "./seeded-random-source";
import { SeedDeriver } from "./seed-deriver";
import { SubStreamKey } from "./sub-stream-key";
import { SubStreamPurpose } from "./sub-stream-purpose";

interface Props {
  seed: number | null;
  /** Schema part of every key: the schema name, or the default one for a single schema */
  schema: string;
}

interface StreamProps {
  route: NodeRoute;
  purpose: SubStreamPurpose;
}

interface Stream {
  key: SubStreamKey;
  utils: ChacaUtils;
  datatypeModule: DatatypeModule;
  modules: ChacaModules | null;
}

/**
 * Hands out the randomness of each field and purpose.
 *
 * Without a seed it returns the shared `utils` and `datatypeModule`, so nothing
 * changes. With one, each key gets its own seeded stream, created once: asking
 * twice for the same key returns the same stream, never a copy that would repeat
 * the sequence.
 */
export class SubStreams {
  private readonly seed: number | null;
  private readonly schema: string;
  private readonly streams: Stream[] = [];
  private readonly deriver = new SeedDeriver();

  constructor(
    private readonly utils: ChacaUtils,
    private readonly binding: RandomBinding,
    private readonly modules: ChacaModules,
    { seed, schema }: Props,
  ) {
    this.seed = seed;
    this.schema = schema;
  }

  utilsFor(props: StreamProps): ChacaUtils {
    if (this.seed === null) {
      return this.utils;
    }

    return this.stream(this.seed, props).utils;
  }

  datatypeFor(props: StreamProps): DatatypeModule {
    if (this.seed === null) {
      return this.modules.datatype;
    }

    return this.stream(this.seed, props).datatypeModule;
  }

  /**
   * Runs a user function of the field with the global `modules` bound to the
   * stream of `purpose`, and with the modules it receives in its props drawing
   * from that same stream. Without a seed it just runs it with the instance's modules.
   */
  callFor(props: StreamProps): FieldCall {
    if (this.seed === null) {
      return new FieldCall(this.binding, null, this.modules);
    }

    const stream = this.stream(this.seed, props);

    if (stream.modules === null) {
      stream.modules = this.modules.fork(stream.utils);
    }

    return new FieldCall(this.binding, stream.utils, stream.modules);
  }

  private stream(seed: number, { route, purpose }: StreamProps): Stream {
    const key = new SubStreamKey({
      schema: this.schema,
      route: route.pop(),
      purpose: purpose,
    });

    const found = this.streams.find((s) => {
      return s.key.equals(key);
    });

    if (found) {
      return found;
    }

    const derived = this.deriver.execute({ seed: seed, key: key });
    const utils = new ChacaUtils(new SeededRandomSource(derived));
    const stream = {
      key: key,
      utils: utils,
      datatypeModule: new DatatypeModule(utils),
      modules: null,
    };

    this.streams.push(stream);

    return stream;
  }
}
