import { describe, expect, it } from 'vitest';
import { readConfig } from './config.ts';

describe('readConfig', () => {
  it('needs no settings for development', () => {
    expect(readConfig({})).toEqual({
      production: false,
      host: '127.0.0.1',
      port: 3000,
      trustedProxies: 0,
      databaseUri: 'mongodb://127.0.0.1:27017/syllabus-admin?replicaSet=rs0',
      logLevel: 'info',
    });
  });

  it('reads the settings that are supplied', () => {
    expect(
      readConfig({
        NODE_ENV: 'production',
        HOST: '0.0.0.0',
        PORT: '8080',
        TRUSTED_PROXIES: '1',
        MONGODB_URI: 'mongodb+srv://db.example.com/app',
        LOG_LEVEL: 'warn',
      }),
    ).toEqual({
      production: true,
      host: '0.0.0.0',
      port: 8080,
      trustedProxies: 1,
      databaseUri: 'mongodb+srv://db.example.com/app',
      logLevel: 'warn',
    });
  });

  it('treats empty settings as not set', () => {
    expect(readConfig({ PORT: '', MONGODB_URI: '' })).toEqual(readConfig({}));
  });

  it('never falls back to the local database in production', () => {
    expect(() => readConfig({ NODE_ENV: 'production' })).toThrow('MONGODB_URI');
  });

  it('names every bad setting without repeating its value', () => {
    const read = () => readConfig({ PORT: 'abc', MONGODB_URI: 'user:hunter2@db.example.com' });
    expect(read).toThrow('PORT');
    expect(read).toThrow('MONGODB_URI');
    expect(read).not.toThrow('hunter2');
  });
});
