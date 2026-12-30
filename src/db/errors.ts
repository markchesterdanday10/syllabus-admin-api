import { MongoServerError } from 'mongodb';

/** Whether a unique index refused the record. */
export function isDuplicate(error: unknown): boolean {
  return error instanceof MongoServerError && error.code === 11000;
}

/**
 * Runs `save`, or throws what `refusal` returns when a unique index refuses the record. Checking
 * first would not be enough, because two requests can pass a check at the same moment.
 */
export async function saveUnique<T>(save: () => Promise<T>, refusal: () => Error): Promise<T> {
  try {
    return await save();
  } catch (error) {
    throw isDuplicate(error) ? refusal() : error;
  }
}
