import { ChacaModules } from "../../modules";
import { DatatypeModule } from "../../modules/datatype";
import { NodeRoute } from "../input-tree/core/node/value-object/route";
import { ChacaUtils } from "../utils";
import { FieldCall } from "./field-call";
import { SeededRandomSource } from "./seeded-random-source";
import { SeedDeriver } from "./seed-deriver";
import { SubStreamKey } from "./sub-stream-key";
import { SubStreamPurpose } from "./sub-stream-purpose";

interface Props {
  seed: number | null;
}

interface StreamProps {
  route: NodeRoute;
  purpose: SubStreamPurpose;
}

interface ModulesProps {
  route: NodeRoute;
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
  private readonly streams: Stream[] = [];
  private readonly deriver = new SeedDeriver();

  constructor(
    private readonly utils: ChacaUtils,
    private readonly modules: ChacaModules,
    { seed }: Props,
  ) {
    this.seed = seed;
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
   * The modules a field function receives in its props: the instance's own
   * ones without a seed, and a fork of them over the field's value stream with one.
   */
  modulesFor({ route }: ModulesProps): ChacaModules {
    if (this.seed === null) {
      return this.modules;
    }

    const stream = this.stream(this.seed, {
      route: route,
      purpose: SubStreamPurpose.Value,
    });

    if (stream.modules === null) {
      stream.modules = this.modules.fork(stream.utils);
    }

    return stream.modules;
  }

  /**
   * Runs a field function with the global `modules` bound to the field's value
   * stream. Without a seed it just runs it.
   */
  callFor({ route }: ModulesProps): FieldCall {
    if (this.seed === null) {
      return new FieldCall(this.utils, null);
    }

    const stream = this.stream(this.seed, {
      route: route,
      purpose: SubStreamPurpose.Value,
    });

    return new FieldCall(this.utils, stream.utils);
  }

  private stream(seed: number, { route, purpose }: StreamProps): Stream {
    const [schema] = route.array();

    const key = new SubStreamKey({
      schema: schema,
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
