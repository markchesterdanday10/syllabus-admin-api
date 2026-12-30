import { type Collection, type Document, MongoServerError } from 'mongodb';
import type { FoundPage, PageSource } from './database.types.ts';
import type { ListQuery } from './list-query.types.ts';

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

/** Orders text like a person would: "de la Cruz" and "Peña" are not put after "Z". */
const COLLATION = { locale: 'en', strength: 1 };

/** Filters, searches, sorts and pages a collection. `Found` is a record after `prepare`. */
export async function findPage<T extends Document, Found extends Document = T>(
  collection: Collection<T>,
  { page, pageSize, sort, direction, search }: ListQuery,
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

/** A step for `prepare` that adds the records whose ID is in `field`, as a list named `as`. */
export function lookUp(
  { collectionName }: Pick<Collection, 'collectionName'>,
  field: string,
  as: string,
): Document {
  return { $lookup: { from: collectionName, localField: field, foreignField: '_id', as } };
}
