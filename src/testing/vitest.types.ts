import 'vitest';

declare module 'vitest' {
  /** What `global-setup.ts` hands to the specs. */
  interface ProvidedContext {
    mongoUri: string;
  }
}
