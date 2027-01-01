import settings from 'config';
import { readConfig } from './config.ts';
import { connectDatabase } from './db/database.ts';
import { usersRepository } from './users/users.repository.ts';

/**
 * Makes an existing account an administrator. Signing up only creates faculty accounts, so the
 * first administrator needs this. Later ones can get their role in the admin panel.
 */
const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Add the email of an existing account: pnpm make-admin name@example.com');
  process.exit(1);
}

const database = await connectDatabase(readConfig(settings, process.env.NODE_ENV).databaseUri);
try {
  const users = usersRepository(database);
  const user = await users.findByEmail(email);
  if (user) {
    await users.update(user._id, { role: 'administrator' });
    console.log(`${user.name} (${email}) is now an administrator.`);
  } else {
    console.error(`No account uses ${email}. Sign up in the admin panel first.`);
    process.exitCode = 1;
  }
} finally {
  await database.close();
}
