import { z } from 'zod';
import { validationFailed } from './errors.utils.ts';

/** Reads the body as `schema` describes, or throws a 422 with one message per wrong field. */
export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  return parseValues(schema, requireObject(body));
}

/** For values that are always an object, such as a query. */
export function parseValues<T>(schema: z.ZodType<T>, values: object): T {
  const result = schema.safeParse(values);
  if (result.success) {
    return result.data;
  }
  const fieldErrors: Record<string, string> = {};
  for (const { path, message } of result.error.issues) {
    // Only the first problem of a field, so people can fix them one at a time.
    fieldErrors[String(path[0])] ??= message;
  }
  throw validationFailed(fieldErrors);
}

/** Like `parseBody`, but only checks the supplied fields. At least one known field is needed. */
export function parseChanges<T extends z.ZodRawShape>(schema: z.ZodObject<T>, body: unknown) {
  const supplied = requireObject(body);
  if (!Object.keys(schema.shape).some((field) => Object.hasOwn(supplied, field))) {
    throw validationFailed({}, 'Provide at least one field to change.');
  }
  return parseBody(schema.partial(), supplied);
}

function requireObject(body: unknown): object {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw validationFailed({}, 'The request body must be a JSON object.');
  }
  return body;
}

const REQUIRED = 'This field is required.';
const BAD_EMAIL = 'Enter a valid email address.';
const BAD_PASSWORD = 'Use 8 to 128 characters.';
const BAD_DATE = 'Enter a valid date as YYYY-MM-DD.';

/** Text without the spaces around it. */
export const text = (maxLength: number) =>
  z.string(REQUIRED).trim().min(1, REQUIRED).max(maxLength, `Use at most ${maxLength} characters.`);

/** Stops at the length, because the pattern gets very slow on long text. */
export const email = z
  .string(BAD_EMAIL)
  .trim()
  .toLowerCase()
  .max(254, { error: BAD_EMAIL, abort: true })
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, BAD_EMAIL);

/** Used exactly as sent, including spaces. */
export const newPassword = z.string(BAD_PASSWORD).min(8, BAD_PASSWORD).max(128, BAD_PASSWORD);

/** A password or token to compare with a stored one, so the rules for new ones do not apply. */
export const secret = z.string(REQUIRED).min(1, REQUIRED);

/** A day that exists, so not `2030-02-30`. */
export const calendarDate = z.string(BAD_DATE).trim().pipe(z.iso.date(BAD_DATE));

export const oneOf = <const T extends readonly string[]>(allowed: T) =>
  z.enum(allowed, `Use one of: ${allowed.join(', ')}.`);
