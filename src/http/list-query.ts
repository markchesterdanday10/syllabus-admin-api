import type { Request } from 'express';
import { z } from 'zod';
import type { ListOptions, ListQuery, Page } from '../shared/list-query.types.ts';
import { oneOf, parseValues } from './request-values.ts';

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;
const BAD_PAGE = 'Use a whole number of 1 or more.';
const BAD_PAGE_SIZE = `Use a whole number from 1 to ${MAX_PAGE_SIZE}.`;

const wholeNumber = (max: number, message: string) =>
  z
    .string()
    .regex(/^\d+$/, message)
    .transform(Number)
    .refine((value) => value >= 1 && value <= max, message);

/** Describes the query of one list, for `parseListQuery`. */
export const listQuery = <
  const Sorts extends readonly [string, ...string[]],
  Filters extends z.ZodRawShape,
>({
  sorts,
  direction,
  filters,
}: ListOptions<Sorts, Filters>) =>
  z.object({
    page: wholeNumber(Number.MAX_SAFE_INTEGER, BAD_PAGE).default(1),
    pageSize: wholeNumber(MAX_PAGE_SIZE, BAD_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
    sort: oneOf(sorts).default(sorts[0]),
    direction: oneOf(['asc', 'desc']).default(direction),
    search: z.string().trim().optional(),
    ...z.object(filters).partial().shape,
  });

/** Reads the query, or throws a 422 that names every wrong parameter. */
export function parseListQuery<T>(schema: z.ZodType<T>, query: Request['query']): T {
  // A parameter that is sent twice arrives as a list. Only the first one counts.
  const first = Object.entries(query).map(([name, value]) => [
    name,
    Array.isArray(value) ? value[0] : value,
  ]);
  return parseValues(schema, Object.fromEntries(first) as object);
}

export function toPage<Stored, T>(
  { page, pageSize }: ListQuery,
  { records, total }: { records: Stored[]; total: number },
  toItem: (record: Stored) => T,
): Page<T> {
  return { items: records.map(toItem), total, page, pageSize };
}
