import type { Database } from '../db/database.ts';
import { findPage } from '../db/find-page.ts';
import type { UserRecord } from '../db/records.ts';
import type { ListQuery } from '../http/list-query.ts';
import type { Department, Role } from '../models.ts';
import type { StoredUser } from './user.ts';

/** What no two accounts may share. */
export type UniqueValues = Partial<Pick<UserRecord, 'email' | 'employeeId'>>;

export interface UserListQuery extends ListQuery {
  department?: Department | undefined;
  role?: Role | undefined;
}

const WITHOUT_HASH = { projection: { passwordHash: 0 } } as const;

export type UsersRepository = ReturnType<typeof usersRepository>;

export function usersRepository({ collections, transaction, lock }: Database) {
  const { users, formerUsers, notifications, sessions, passwordResets } = collections;

  return {
    find: (id: string): Promise<StoredUser | null> => users.findOne({ _id: id }, WITHOUT_HASH),

    findByEmail: (email: string): Promise<StoredUser | null> =>
      users.findOne({ email }, WITHOUT_HASH),

    /** `within` limits the list whatever the query asks for. */
    page: ({ department, role, ...query }: UserListQuery, within: Department | 'all') =>
      findPage<UserRecord, StoredUser>(users, query, {
        filter: {
          $and: [within === 'all' ? {} : { department: within }, { department, role }],
        },
        searchIn: ['name', 'email', 'employeeId'],
        prepare: [{ $unset: 'passwordHash' }],
      }),

    /** Only for comparing a password. */
    findWithHash: (by: { _id: string } | { email: string }): Promise<UserRecord | null> =>
      users.findOne(by),

    /** Which of the values another account already uses. */
    async findTaken(values: UniqueValues, exceptId?: string): Promise<(keyof UniqueValues)[]> {
      const fields = (['email', 'employeeId'] as const).filter(
        (field) => values[field] !== undefined,
      );
      const found = await Promise.all(
        fields.map((field) =>
          users.countDocuments(
            { [field]: values[field], ...(exceptId !== undefined && { _id: { $ne: exceptId } }) },
            { limit: 1 },
          ),
        ),
      );
      return fields.filter((_, index) => found[index] !== 0);
    },

    async insert(user: UserRecord): Promise<void> {
      await users.insertOne(user);
    },

    /** Returns the changed account, or null if it no longer exists. */
    update: (id: string, changes: Partial<Omit<UserRecord, '_id'>>): Promise<StoredUser | null> =>
      users.findOneAndUpdate(
        { _id: id },
        { $set: changes },
        { ...WITHOUT_HASH, returnDocument: 'after' },
      ),

    /**
     * Deletes the account with everything private in it. Its name stays, because syllabi and
     * comments show it. The last administrator is kept.
     */
    remove: (id: string): Promise<'removed' | 'last-administrator'> =>
      transaction(async (session) => {
        // Without this, two administrators could leave at the same moment, each seeing the other.
        await lock('administrators', session);
        const user = await users.findOne({ _id: id }, { session });
        if (!user) {
          return 'removed';
        }
        const { name, department, role } = user;
        if (
          role === 'administrator' &&
          (await users.countDocuments({ role: 'administrator' }, { session })) === 1
        ) {
          return 'last-administrator';
        }
        await formerUsers.insertOne({ _id: id, name, department }, { session });
        await notifications.deleteMany({ userId: id }, { session });
        await sessions.deleteMany({ userId: id }, { session });
        await passwordResets.deleteMany({ userId: id }, { session });
        await users.deleteOne({ _id: id }, { session });
        return 'removed';
      }),
  };
}
