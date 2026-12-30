import { describe, expect, it } from 'vitest';
import { readConfig } from './config.ts';

describe('readConfig', () => {
  it('needs no settings for development', () => {
    expect(readConfig({})).toEqual({
      production: false,
      host: '127.0.0.1',
      port: 3000,
      trustedProxies: 0,
      appUrl: 'http://localhost:4200',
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
        APP_URL: 'https://panel.example.com',
        MONGODB_URI: 'mongodb+srv://db.example.com/app',
        LOG_LEVEL: 'warn',
      }),
    ).toEqual({
      production: true,
      host: '0.0.0.0',
      port: 8080,
      trustedProxies: 1,
      appUrl: 'https://panel.example.com',
      databaseUri: 'mongodb+srv://db.example.com/app',
      logLevel: 'warn',
    });
  });

  it('treats empty settings as not set', () => {
    expect(readConfig({ PORT: '', MONGODB_URI: '' })).toEqual(readConfig({}));
  });

  it('never falls back to local addresses in production', () => {
    const read = () => readConfig({ NODE_ENV: 'production' });
    expect(read).toThrow('MONGODB_URI: Required in production.');
    expect(read).toThrow('APP_URL: Required in production.');
  });

  it('names every bad setting without repeating its value', () => {
    const read = () => readConfig({ PORT: 'abc', MONGODB_URI: 'user:hunter2@db.example.com' });
    expect(read).toThrow('PORT');
    expect(read).toThrow('MONGODB_URI');
    expect(read).not.toThrow('hunter2');
  });
});
