import { once } from 'node:events';
import { createServer } from 'node:net';

/** Otherwise the package would quietly choose another port, and the API would not find it. */
export async function requireFreePort(port: number): Promise<void> {
  const probe = createServer().listen(port, '127.0.0.1');
  try {
    await once(probe, 'listening');
  } catch {
    console.error(`Port ${port} is in use. Is the database already running?`);
    process.exit(1);
  }
  probe.close();
  await once(probe, 'close');
}
