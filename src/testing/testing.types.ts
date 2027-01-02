import type { Router } from 'express';
import type { Collections, Database } from '../shared/database.types.ts';
import type { UserRecord } from '../shared/records.types.ts';
import type { ACCOUNTS } from './accounts.ts';
import type { ApiClient } from './api-client.ts';

export interface Answer<T> {
  status: number;
  headers: Headers;
  body: T;
}

export interface Mail {
  to: string;
  link: string;
}

export interface TestAppOptions {
  mails?: Mail[];
  /** Whether the server behaves as it does in production. Not by default. */
  production?: boolean;
}

export interface TestApi {
  readonly database: Database;
  readonly collections: Collections;
  /** What was sent since the test began. */
  readonly mails: Mail[];
  /** Adds an account that `logIn` can use. */
  addUser: (values?: Partial<UserRecord>) => Promise<UserRecord>;
  /** A browser that is not logged in. */
  visitor: () => ApiClient;
  /** A browser that is logged in as one of `ACCOUNTS`, or as someone from `addUser`. */
  logIn: (who: keyof typeof ACCOUNTS | { email: string }) => Promise<ApiClient>;
}

export interface ContractSchema {
  $ref?: string;
  enum?: string[];
  properties?: Record<string, ContractSchema>;
  additionalProperties?: unknown;
  examples?: unknown[];
}

export interface ContractResponse {
  $ref?: string;
  content?: { 'application/json': { schema: ContractSchema } };
}

export interface Contract {
  paths: Record<
    string,
    Record<string, { responses: Record<string, ContractResponse> } | undefined>
  >;
  components: {
    schemas: Record<string, ContractSchema>;
    responses: Record<string, ContractResponse>;
  };
}

export type RouteHandler = Partial<Pick<Router, 'stack'>>;
