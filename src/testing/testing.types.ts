import type { RequestHandler, Router } from 'express';
import type { Collections, Database } from '../shared/database.types.ts';
import type { Department, Role, SyllabusStatus } from '../shared/models.types.ts';
import type { ApiClient } from './api-client.ts';
import type { SEED_IDS } from './seed-data.ts';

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
  docs?: RequestHandler;
}

export interface TestApi {
  readonly database: Database;
  readonly collections: Collections;
  /** What was sent since the test began. */
  readonly mails: Mail[];
  /** A browser that is not logged in. */
  visitor: () => ApiClient;
  /** A browser that is logged in as one of the seeded people. */
  logIn: (who: keyof typeof SEED_IDS | { email: string }) => Promise<ApiClient>;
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

export type UserRow = [name: string, emailName: string, department: Department, role: Role];

export type SubjectRow = [
  courseCode: string,
  title: string,
  creditUnits: number,
  description: string,
];

export type SyllabusRow = [
  author: number,
  subject: number,
  schoolYear: number,
  label: string,
  status: SyllabusStatus,
  pastVersions: number,
  pdf?: [name: string, sizeBytes: number],
];

export type CommentRow = [syllabus: number, author: number, body: string];
