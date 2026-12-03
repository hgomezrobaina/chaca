import { DatatypeModule } from "../../modules/datatype";
import { NodeRoute } from "../input-tree/core/node/value-object/route";
import { ChacaUtils } from "../utils";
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

interface Stream {
  key: SubStreamKey;
  utils: ChacaUtils;
  datatypeModule: DatatypeModule;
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
    private readonly datatypeModule: DatatypeModule,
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
      return this.datatypeModule;
    }

    return this.stream(this.seed, props).datatypeModule;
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
    };

    this.streams.push(stream);

    return stream;
  }
}
