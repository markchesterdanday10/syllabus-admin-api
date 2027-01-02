import type { GivenParts, Parts, Recipes } from './container.types.ts';
import { RECIPES } from './recipes.ts';

/** Creates each part of the server when it is first needed, and only once. */
export class Container {
  readonly #recipes: Recipes;
  readonly #made = new Map<keyof Parts, unknown>();
  /** What is being created right now, each because the one before it needs it. */
  readonly #making = new Set<keyof Parts>();

  /** `replacements` are used instead of the normal recipes, such as a mailer that sends nothing. */
  constructor({ config, logger, database }: GivenParts, replacements: Partial<Recipes> = {}) {
    this.#recipes = {
      ...RECIPES,
      config: () => config,
      logger: () => logger,
      database: () => database,
      ...replacements,
    };
  }

  get<Name extends keyof Parts>(name: Name): Parts[Name] {
    if (!this.#made.has(name)) {
      this.#made.set(name, this.#make(name));
    }
    return this.#made.get(name) as Parts[Name];
  }

  #make<Name extends keyof Parts>(name: Name): Parts[Name] {
    if (this.#making.has(name)) {
      throw new Error(`These parts need each other: ${[...this.#making, name].join(' > ')}`);
    }
    this.#making.add(name);
    try {
      return this.#recipes[name](this);
    } finally {
      this.#making.delete(name);
    }
  }
}
