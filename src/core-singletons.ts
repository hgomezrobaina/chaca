import { ChacaUtils } from "./core/utils";
import { MathRandomSource } from "./core/random/math-random-source";
import { RandomBinding } from "./core/random/random-binding";
import { ChacaModules } from "./modules";

/**
 * Environment-agnostic singletons shared by every entry point (node, browser).
 * They carry no filesystem dependency, so both builds reuse them; only the
 * `chaca` instance differs per entry because of its injected `FileWriter`.
 */
/** What the global `utils` draw from; seeded field functions swap it while they run */
export const randomBinding = new RandomBinding(new MathRandomSource());
export const utils = new ChacaUtils(randomBinding);
export const modules = new ChacaModules(utils);
