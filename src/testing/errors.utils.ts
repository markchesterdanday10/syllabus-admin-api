import { expect } from 'vitest';
import type { ApiErrorBody, ApiErrorCode } from '../shared/errors.types.ts';
import { ApiError } from '../shared/errors.utils.ts';
import type { Answer } from './testing.types.ts';

/** Checks the status, the code and exactly which fields are reported. */
export async function expectError(
  answer: Promise<Answer<unknown>>,
  status: number,
  code: ApiErrorCode,
  fields: string[] = [],
): Promise<void> {
  const { status: actualStatus, body } = await answer;
  const error = body as ApiErrorBody;
  expect({
    status: actualStatus,
    code: error.code,
    fields: Object.keys(error.fieldErrors ?? {}).sort(),
  }).toEqual({ status, code, fields: [...fields].sort() });
}

/** What a client would be told about the error that `read` throws. */
export function problemOf(read: () => unknown) {
  try {
    read();
  } catch (error) {
    if (error instanceof ApiError) {
      return { status: error.status, ...error.body };
    }
    throw error;
  }
  throw new Error('Nothing was refused.');
}
