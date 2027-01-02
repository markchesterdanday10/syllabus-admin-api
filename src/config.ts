import { z } from 'zod';
import type { Config } from './shared/config.types.ts';
import { email } from './shared/request-values.utils.ts';

const LOCAL_APP = 'http://localhost:4200';
const LOCAL_DATABASE = 'mongodb://127.0.0.1:27017/syllabus-admin?replicaSet=rs0';

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    server: z.object({
      host: z.string(),
      // Coerced, because environment variables are always text.
      port: z.coerce.number().int().min(0).max(65535),
      trustedProxies: z.coerce.number().int().min(0).max(10),
    }),
    appUrl: z.url({ protocol: /^https?$/ }).optional(),
    mongodb: z.object({
      uri: z
        .string()
        .regex(/^mongodb(\+srv)?:\/\//, 'Must start with mongodb:// or mongodb+srv://.')
        .optional(),
    }),
    superAdmins: z.array(email),
    logLevel: z.enum(['debug', 'info', 'warn', 'error', 'silent']),
  })
  .superRefine(({ NODE_ENV, appUrl, mongodb }, context) => {
    if (NODE_ENV === 'production' && appUrl === undefined) {
      context.addIssue({ code: 'custom', path: ['appUrl'], message: 'Required in production.' });
    }
    if (NODE_ENV === 'production' && mongodb.uri === undefined) {
      const path = ['mongodb', 'uri'];
      context.addIssue({ code: 'custom', path, message: 'Required in production.' });
    }
  });

/**
 * Checks the settings that the `config` package read, or throws one error that names every bad one.
 * Values are never included.
 */
export function readConfig(settings: object, nodeEnv: string | undefined): Config {
  // An empty setting, such as `"uri": ""`, counts as not set.
  const supplied = JSON.parse(JSON.stringify(settings), (_name, value: unknown) =>
    value === '' ? undefined : value,
  ) as object;
  const result = schema.safeParse({ ...supplied, NODE_ENV: nodeEnv });
  if (!result.success) {
    const problems = result.error.issues.map(
      ({ path, message }) => `  ${path.join('.')}: ${message}`,
    );
    throw new Error(`Some settings are not valid:\n${problems.join('\n')}`);
  }
  const { NODE_ENV, server, appUrl, mongodb, superAdmins, logLevel } = result.data;
  return {
    production: NODE_ENV === 'production',
    host: server.host,
    port: server.port,
    trustedProxies: server.trustedProxies,
    appUrl: appUrl ?? LOCAL_APP,
    databaseUri: mongodb.uri ?? LOCAL_DATABASE,
    superAdmins,
    logLevel,
  };
}
