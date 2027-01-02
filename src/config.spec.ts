import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readConfig } from './config.ts';

describe('readConfig', () => {
  // Read directly, because the `config` package would add the `local.json` of this computer.
  const defaults = JSON.parse(
    readFileSync(new URL('../config/default.json', import.meta.url), 'utf8'),
  ) as object;

  it('needs only the committed defaults for development', () => {
    expect(readConfig(defaults, undefined)).toEqual({
      production: false,
      host: '127.0.0.1',
      port: 3000,
      trustedProxies: 0,
      appUrl: 'http://localhost:4200',
      databaseUri: 'mongodb://127.0.0.1:27017/syllabus-admin?replicaSet=rs0',
      superAdmins: [],
      logLevel: 'info',
    });
  });

  it('reads the settings that are supplied, also as text from the environment', () => {
    expect(
      readConfig(
        {
          server: { host: '0.0.0.0', port: '8080', trustedProxies: '1' },
          appUrl: 'https://panel.example.com',
          mongodb: { uri: 'mongodb+srv://db.example.com/app' },
          superAdmins: ['Super@Example.com'],
          logLevel: 'warn',
        },
        'production',
      ),
    ).toEqual({
      production: true,
      host: '0.0.0.0',
      port: 8080,
      trustedProxies: 1,
      appUrl: 'https://panel.example.com',
      databaseUri: 'mongodb+srv://db.example.com/app',
      superAdmins: ['super@example.com'],
      logLevel: 'warn',
    });
  });

  it('never falls back to local addresses in production', () => {
    const read = () => readConfig(defaults, 'production');
    expect(read).toThrow('mongodb.uri: Required in production.');
    expect(read).toThrow('appUrl: Required in production.');
  });

  it('names every bad setting without repeating its value', () => {
    const read = () =>
      readConfig(
        {
          ...defaults,
          server: { host: '127.0.0.1', port: 'abc', trustedProxies: 0 },
          mongodb: { uri: 'user:hunter2@db.example.com' },
          superAdmins: ['not-an-email'],
        },
        undefined,
      );
    expect(read).toThrow('server.port');
    expect(read).toThrow('mongodb.uri');
    expect(read).toThrow('superAdmins.0');
    expect(read).not.toThrow('hunter2');
    expect(read).not.toThrow('not-an-email');
  });

  it('refuses an unknown environment', () => {
    expect(() => readConfig(defaults, 'prod')).toThrow('NODE_ENV');
  });
});
