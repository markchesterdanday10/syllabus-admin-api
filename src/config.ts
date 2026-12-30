import { z } from 'zod';

const LOCAL_DATABASE = 'mongodb://127.0.0.1:27017/syllabus-admin?replicaSet=rs0';

const settings = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    /** Only this computer can reach the default. A hosted server needs `0.0.0.0`. */
    HOST: z.string().default('127.0.0.1'),
    PORT: z.coerce.number().int().min(0).max(65535).default(3000),
    TRUSTED_PROXIES: z.coerce.number().int().min(0).max(10).default(0),
    APP_URL: z.url({ protocol: /^https?$/ }).optional(),
    MONGODB_URI: z
      .string()
      .regex(/^mongodb(\+srv)?:\/\//, 'Must start with mongodb:// or mongodb+srv://.')
      .optional(),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'silent']).default('info'),
  })
  .superRefine(({ NODE_ENV, ...values }, context) => {
    for (const name of ['APP_URL', 'MONGODB_URI'] as const) {
      if (NODE_ENV === 'production' && values[name] === undefined) {
        context.addIssue({ code: 'custom', path: [name], message: 'Required in production.' });
      }
    }
  });

export interface Config {
  production: boolean;
  host: string;
  port: number;
  /** How many proxies in front of the server may say who the client is. */
  trustedProxies: number;
  /** The frontend's address, for links in emails. */
  appUrl: string;
  databaseUri: string;
  logLevel: 'debug' | 'info' | 'warn' | 'error' | 'silent';
}

/** Reads the settings, or throws one error that names every bad one. Values are never included. */
export function readConfig(env: NodeJS.ProcessEnv): Config {
  // An empty line in `.env`, such as `PORT=`, counts as not set.
  const supplied = Object.fromEntries(Object.entries(env).filter(([, value]) => value !== ''));
  const result = settings.safeParse(supplied);
  if (!result.success) {
    const problems = result.error.issues.map(
      ({ path, message }) => `  ${path.join('.')}: ${message}`,
    );
    throw new Error(`Some settings are not valid:\n${problems.join('\n')}`);
  }
  const { NODE_ENV, HOST, PORT, TRUSTED_PROXIES, APP_URL, MONGODB_URI, LOG_LEVEL } = result.data;
  return {
    production: NODE_ENV === 'production',
    host: HOST,
    port: PORT,
    trustedProxies: TRUSTED_PROXIES,
    appUrl: APP_URL ?? 'http://localhost:4200',
    databaseUri: MONGODB_URI ?? LOCAL_DATABASE,
    logLevel: LOG_LEVEL,
  };
}
