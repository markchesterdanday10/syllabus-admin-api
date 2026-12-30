import { beforeEach, describe, expect, it } from 'vitest';
import { useDatabase } from '../testing/database.utils.ts';
import { newSubject } from '../testing/records.utils.ts';
import { findPage } from './database.utils.ts';
import type { ListQuery } from './list-query.types.ts';
import type { SubjectRecord } from './records.types.ts';

const database = useDatabase();

const TITLES = [
  'Zoology',
  'peña',
  'Pena',
  'de la Cruz',
  'C++ (basics)',
  '100% [new]',
  'a.b\\c',
  '9',
];

beforeEach(async () => {
  await database().collections.subjects.insertMany(
    TITLES.map((title, index) =>
      newSubject({
        _id: `subject-${index}`,
        courseCode: `CODE-${index}`,
        title,
        description: 'Not searched: zoology.',
        creditUnits: index % 2,
      }),
    ),
  );
});

const DEFAULTS = { page: 1, pageSize: 10, sort: 'title', direction: 'asc' } as const;
describe('findPage', () => {
  const find = async (request: Partial<ListQuery>, filter = {}) => {
    const { subjects } = database().collections;
    const source = { filter, searchIn: ['title', 'courseCode'] };
    const { records, total } = await findPage(subjects, { ...DEFAULTS, ...request }, source);
    return { titles: records.map(({ title }) => title), total };
  };

  it('sorts text without looking at case or accents, and equal values by ID', async () => {
    const sorted = ['100% [new]', '9', 'a.b\\c', 'C++ (basics)', 'de la Cruz'];
    expect((await find({})).titles).toEqual([...sorted, 'peña', 'Pena', 'Zoology']);
    const { titles } = await find({ direction: 'desc' });
    expect(titles).toEqual(['Zoology', 'peña', 'Pena', ...sorted.reverse()]);
  });

  it('gives pages that never overlap, also when many values are equal', async () => {
    const pages = await Promise.all(
      [1, 2, 3, 4].map((page) => find({ page, pageSize: 3, sort: 'creditUnits' })),
    );
    expect(pages.map(({ titles }) => titles.length)).toEqual([3, 3, 2, 0]);
    expect(pages.map(({ total }) => total)).toEqual([8, 8, 8, 8]);
    expect(new Set(pages.flatMap(({ titles }) => titles)).size).toBe(8);
  });

  it('answers a page number far past the end', async () => {
    expect(await find({ page: Number.MAX_SAFE_INTEGER, pageSize: 100 })).toEqual({
      titles: [],
      total: 8,
    });
  });

  it('searches for part of the named fields, ignoring case', async () => {
    expect(await find({ search: 'PEÑ' })).toEqual({ titles: ['peña'], total: 1 });
    expect((await find({ search: 'code-3' })).titles).toEqual(['de la Cruz']);
    expect((await find({ search: 'zoology' })).total).toBe(1);
  });

  it.each([
    ['.', ['a.b\\c']],
    ['c++ (', ['C++ (basics)']],
    ['% [', ['100% [new]']],
    ['b\\c', ['a.b\\c']],
    ['.*', []],
    ['^9$', []],
    ['peña|9', []],
    ['\u0000', []],
    ['\u2003', []],
    ['('.repeat(15_000), []],
  ])('takes a search for %j literally', async (search, titles) => {
    expect((await find({ search })).titles).toEqual(titles);
  });

  it('only counts and returns what the filter allows', async () => {
    const filter = { creditUnits: 1 };
    expect((await find({}, filter)).total).toBe(4);
    expect(await find({ search: 'zoology' }, filter)).toEqual({ titles: [], total: 0 });
  });

  it('can search and sort what a step before it adds', async () => {
    const { subjects } = database().collections;
    const { records } = await findPage<SubjectRecord, SubjectRecord & { label: string }>(
      subjects,
      { ...DEFAULTS, sort: 'label', direction: 'desc', search: 'x-p' },
      {
        filter: {},
        searchIn: ['label'],
        prepare: [{ $set: { label: { $concat: ['X-', '$title'] } } }],
      },
    );
    expect(records.map(({ label }) => label)).toEqual(['X-peña', 'X-Pena']);
  });
});
