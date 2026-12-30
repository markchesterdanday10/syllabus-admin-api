import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';

/**
 * Runs MongoDB for development until it is stopped with Ctrl+C. The first run downloads it. The
 * port and the replica set's name are part of the default address in `src/config.ts`.
 */
const PORT = 27017;
const dbPath = resolve('.data/db');

await requireFreePort();
await mkdir(dbPath, { recursive: true });
console.log('Starting the database. The first time, this also downloads MongoDB.');
const server = await MongoMemoryReplSet.create({
  // A replica set of one, because MongoDB only supports transactions in a replica set.
  replSet: { name: 'rs0', count: 1, storageEngine: 'wiredTiger' },
  instanceOpts: [{ port: PORT, dbPath, storageEngine: 'wiredTiger' }],
});
console.log(`The database is running on port ${PORT}. Its data is in ${dbPath}.`);
console.log('Press Ctrl+C to stop it.');

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void server.stop({ doCleanup: false }).then(() => {
      console.log('The database has stopped. Its data is kept.');
    });
  });
}

/** Otherwise the package would quietly choose another port, and the API would not find it. */
async function requireFreePort(): Promise<void> {
  const probe = createServer().listen(PORT, '127.0.0.1');
  try {
    await once(probe, 'listening');
  } catch {
    console.error(`Port ${PORT} is in use. Is the database already running?`);
    process.exit(1);
  }
  probe.close();
  await once(probe, 'close');
}
