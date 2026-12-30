import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  interface ProvidedContext {
    mongoUri: string;
  }
}

/** One real MongoDB for the whole test run. It keeps its data in a temporary folder. */
export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  const server = await MongoMemoryReplSet.create();
  project.provide('mongoUri', server.getUri());
  return async () => {
    await server.stop();
  };
}
