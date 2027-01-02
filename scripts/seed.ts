import settings from 'config';
import { readConfig } from '../src/config.ts';
import { connectDatabase } from '../src/db/database.ts';
import { SEED_PASSWORD } from '../src/testing/seed-data.ts';
import { seedDatabase } from '../src/testing/seed.utils.ts';

/** Replaces the data of the local database with made-up records. */
const { databaseUri, production, superAdmins } = readConfig(settings, process.env.NODE_ENV);

// This deletes everything and adds an administrator whose password is public.
if (production || !/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(databaseUri)) {
  console.error('Only a database on this computer can be filled with made-up data.');
  process.exit(1);
}

const database = await connectDatabase(databaseUri);
await seedDatabase(database, superAdmins);
await database.close();
console.log('The database now holds the made-up data. Log in with one of these accounts:');
console.log('  admin@example.com, chair@example.com, faculty@example.com');
if (superAdmins.length > 0) {
  console.log(`  Super admins: ${superAdmins.join(', ')}`);
}
console.log(`  Password: ${SEED_PASSWORD}`);
