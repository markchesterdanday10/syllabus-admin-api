/**
 * Database errors carry the record that caused them, so only known-safe parts are logged, not
 * every property as pino does by default.
 */
export function describeError(error: unknown): unknown {
  if (!(error instanceof Error)) {
    return { type: typeof error };
  }
  return {
    type: error.name,
    ...('code' in error && { code: error.code }),
    stack: withoutValues(error.stack ?? error.message),
    ...(error.cause !== undefined && { cause: describeError(error.cause) }),
  };
}

/** A duplicate key message ends with the value, for example an email address. */
function withoutValues(text: string): string {
  return text.replaceAll(/dup key: \{.*\}/g, 'dup key: [hidden]');
}
