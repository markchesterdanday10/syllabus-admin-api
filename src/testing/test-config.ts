import type { Config } from '../shared/config.types.ts';

/** The settings of the server in specs. */
export const TEST_CONFIG: Config = {
  production: false,
  host: '127.0.0.1',
  port: 0,
  // Lets a test choose its network with the X-Forwarded-For header.
  trustedProxies: 1,
  appUrl: 'https://panel.example.com',
  // Specs bring their own database.
  databaseUri: '',
  superAdmins: ['super@example.com'],
  logLevel: 'error',
};
