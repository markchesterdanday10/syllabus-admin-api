import { describe, expect, it } from 'vitest';
import { ApiError } from './errors.utils.ts';
import { listQuery, parseListQuery, toPage } from './list-query.utils.ts';
import { oneOf, text } from './request-values.utils.ts';

const people = listQuery({
  sorts: ['name', 'createdAt'],
  direction: 'desc',
  filters: { role: oneOf(['faculty', 'administrator']), subjectId: text(10) },
});

function wrong(query: Record<string, string>) {
  try {
    parseListQuery(people, query);
  } catch (error) {
    if (error instanceof ApiError) {
      expect(error.status).toBe(422);
      return error.body.fieldErrors;
    }
    throw error;
  }
  return undefined;
}

describe('parseListQuery', () => {
  it('has a default for everything but the search and the filters', () => {
    const defaults = { page: 1, pageSize: 10, sort: 'name', direction: 'desc' };
    expect(parseListQuery(people, {})).toEqual(defaults);
    expect(parseListQuery(people, { other: 'x' })).toEqual(defaults);
  });

  it('reads every parameter', () => {
    const query = {
      page: '2',
      pageSize: '100',
      sort: 'createdAt',
      direction: 'asc',
      search: ' Torres ',
      role: 'faculty',
    };
    expect(parseListQuery(people, query)).toEqual({
      page: 2,
      pageSize: 100,
      sort: 'createdAt',
      direction: 'asc',
      search: 'Torres',
      role: 'faculty',
    });
  });

  it('names every wrong parameter, with a message people can act on', () => {
    const query = { page: '0', pageSize: '101', sort: 'password', direction: 'up', role: 'boss' };
    expect(wrong(query)).toEqual({
      page: 'Use a whole number of 1 or more.',
      pageSize: 'Use a whole number from 1 to 100.',
      sort: 'Use one of: name, createdAt.',
      direction: 'Use one of: asc, desc.',
      role: 'Use one of: faculty, administrator.',
    });
  });

  it.each(['', ' ', '1.5', '-1', '+1', '1e2', '0x1', 'x', '9'.repeat(20)])(
    'refuses %j as a page number',
    (page) => {
      expect(Object.keys(wrong({ page }) ?? {})).toEqual(['page']);
    },
  );

  it.each(['constructor', '__proto__', '$where', ''])('refuses %j as a sort', (sort) => {
    expect(Object.keys(wrong({ sort }) ?? {})).toEqual(['sort']);
  });

  it('uses the first of a repeated parameter, so a filter is always one text', () => {
    expect(parseListQuery(people, { page: ['3', 'x'], subjectId: ['a', 'b'] })).toMatchObject({
      page: 3,
      subjectId: 'a',
    });
  });
});

describe('toPage', () => {
  it('turns each record into an item', () => {
    const query = parseListQuery(people, { page: '2', pageSize: '5' });
    expect(toPage(query, { records: [1, 2], total: 7 }, String)).toEqual({
      items: ['1', '2'],
      total: 7,
      page: 2,
      pageSize: 5,
    });
  });
});
