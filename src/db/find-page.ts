import type { Collection, Document, Filter } from 'mongodb';

interface PageRequest {
  page: number;
  pageSize: number;
  sort: string;
  direction: 'asc' | 'desc';
  search?: string | undefined;
}

interface PageSource<T> {
  /** Which records the list is about. A field that is undefined does not limit it. */
  filter: Filter<T>;
  /** The fields that may contain the search text. */
  searchIn: string[];
  /** Steps before searching and sorting, such as adding fields from another collection. */
  prepare?: Document[];
}

export interface FoundPage<T> {
  records: T[];
  /** Matching records across all pages. */
  total: number;
}

/** Orders text like a person would: "de la Cruz" and "Peña" are not put after "Z". */
const COLLATION = { locale: 'en', strength: 1 };

/** Filters, searches, sorts and pages a collection. `Found` is a record after `prepare`. */
export async function findPage<T extends Document, Found extends Document = T>(
  collection: Collection<T>,
  { page, pageSize, sort, direction, search }: PageRequest,
  { filter, searchIn, prepare = [] }: PageSource<T>,
): Promise<FoundPage<Found>> {
  const matching: Document[] = [{ $match: filter }, ...prepare];
  if (search) {
    matching.push({ $match: { $or: searchIn.map((field) => ({ [field]: containing(search) })) } });
  }
  const [records, counts] = await Promise.all([
    collection
      .aggregate<Found>(
        [
          ...matching,
          // Equal values fall back to the ID, so that pages never overlap.
          { $sort: { [sort]: direction === 'asc' ? 1 : -1, _id: 1 } },
          { $skip: (page - 1) * pageSize },
          { $limit: pageSize },
        ],
        { collation: COLLATION },
      )
      .toArray(),
    collection
      .aggregate<{ total: number }>([...matching, { $count: 'total' }], { collation: COLLATION })
      .toArray(),
  ]);
  return { records, total: counts[0]?.total ?? 0 };
}

/** Every character counts as itself, so a search cannot be a pattern. */
function containing(text: string) {
  const pattern = text.replaceAll(/[\\^$.*+?()[\]{}|]/g, '\\$&');
  // The database refuses this character unless it is written as a code.
  return { $regex: pattern.replaceAll('\0', '\\x00'), $options: 'i' };
}
