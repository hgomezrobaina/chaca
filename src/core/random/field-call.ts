import { ChacaUtils } from "../utils";
import { RandomSource } from "./random-source";

interface Props<R> {
  call: () => R;
}

/**
 * Runs a field function with the global `modules` drawing from the field's
 * stream.
 *
 * The binding lives only while `call` runs synchronously. If the function
 * returns a promise, what it does after its first `await` is no longer bound:
 * that is why the function also receives a seeded `modules` in its props.
 */
export class FieldCall {
  constructor(
    private readonly utils: ChacaUtils,
    private readonly source: RandomSource | null,
  ) {}

  execute<R>({ call }: Props<R>): R {
    if (this.source === null) {
      return call();
    }

    const previous = this.utils.bind(this.source);

    try {
      return call();
    } finally {
      this.utils.unbind(previous);
    }
  }
}
