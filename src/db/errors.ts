import { MongoServerError } from 'mongodb';

/** Whether a unique index refused the record. */
export function isDuplicate(error: unknown): boolean {
  return error instanceof MongoServerError && error.code === 11000;
}
