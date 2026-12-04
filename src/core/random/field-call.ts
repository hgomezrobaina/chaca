import { ChacaModules } from "../../modules";
import { RandomBinding } from "./random-binding";
import { RandomSource } from "./random-source";

interface Props<R> {
  /** The user function; it receives the modules of its stream */
  call: (modules: ChacaModules) => R;
}

/**
 * Runs a user function of a field (the field function, or the callback of
 * `possibleNull`, `isArray`, a probability `chance` or a ref `where`) with the
 * global `modules` drawing from its stream, and hands it the modules of that
 * stream for its props.
 *
 * The binding lives only while `call` runs synchronously. If the function
 * returns a promise, what it does after its first `await` is no longer bound:
 * that is why the function also receives a seeded `modules` in its props.
 */
export class FieldCall {
  constructor(
    private readonly binding: RandomBinding,
    private readonly source: RandomSource | null,
    private readonly modules: ChacaModules,
  ) {}

  execute<R>({ call }: Props<R>): R {
    if (this.source === null) {
      return call(this.modules);
    }

    const previous = this.binding.bind(this.source);

    try {
      return call(this.modules);
    } finally {
      this.binding.unbind(previous);
    }
  }
}
