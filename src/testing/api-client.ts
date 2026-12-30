import { expect } from 'vitest';
import type { ApiErrorBody, ApiErrorCode } from '../http/errors.ts';
import { responseProblems } from './contract.ts';

export interface Answer<T> {
  status: number;
  headers: Headers;
  body: T;
}

/** Acts like one browser running the frontend: keeps cookies and sends the XSRF header. */
export class ApiClient {
  readonly cookies = new Map<string, string>();
  readonly #origin: string;

  constructor(origin: string) {
    this.#origin = origin;
  }

  /** `path` is relative to `/api`. Every answer is compared with the contract. */
  async send<T = undefined>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ): Promise<Answer<T>> {
    const xsrf = this.cookies.get('XSRF-TOKEN');
    const response = await fetch(`${this.#origin}/api${path}`, {
      method,
      headers: {
        Cookie: [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; '),
        ...(xsrf !== undefined && method !== 'GET' && { 'X-XSRF-TOKEN': xsrf }),
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...headers,
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    this.#keepCookies(response.headers.getSetCookie());
    const content = await response.text();
    const parsed = (content ? JSON.parse(content) : undefined) as T;
    expect(responseProblems(method, path, response.status, parsed)).toEqual([]);
    return { status: response.status, headers: response.headers, body: parsed };
  }

  #keepCookies(setCookies: string[]): void {
    for (const setCookie of setCookies) {
      const [, name = '', value = ''] = /^([^=]+)=([^;]*)/.exec(setCookie) ?? [];
      if (value === '') {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, value);
      }
    }
  }
}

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
