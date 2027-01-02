import type { ClientSession } from 'mongodb';
import type { Database, FoundPage } from '../../shared/database.types.ts';
import { findPage } from '../../shared/database.utils.ts';
import type { Department } from '../../shared/models.types.ts';
import type { UserRecord } from '../../shared/records.types.ts';
import type { StoredUser, UniqueValues, UsersStore } from '../../shared/users.types.ts';
import type { UserChanges, UserListQuery } from './users.types.ts';

const WITHOUT_HASH = { projection: { passwordHash: 0 } } as const;

export class UsersRepository implements UsersStore {
  readonly #database: Database;

  constructor(database: Database) {
    this.#database = database;
  }

  find(id: string): Promise<StoredUser | null> {
    return this.#users.findOne({ _id: id }, WITHOUT_HASH);
  }

  findByEmail(email: string): Promise<StoredUser | null> {
    return this.#users.findOne({ email }, WITHOUT_HASH);
  }

  page(
    { department, role, ...query }: UserListQuery,
    within: Department | 'all',
  ): Promise<FoundPage<StoredUser>> {
    return findPage<UserRecord, StoredUser>(this.#users, query, {
      filter: {
        $and: [within === 'all' ? {} : { department: within }, { department, role }],
      },
      searchIn: ['name', 'email', 'employeeId'],
      prepare: [{ $unset: 'passwordHash' }],
    });
  }

  findWithHash(by: { _id: string } | { email: string }): Promise<UserRecord | null> {
    return this.#users.findOne(by);
  }

  async findTaken(values: UniqueValues, exceptId?: string): Promise<(keyof UniqueValues)[]> {
    const fields = (['email', 'employeeId'] as const).filter(
      (field) => values[field] !== undefined,
    );
    const found = await Promise.all(
      fields.map((field) =>
        this.#users.countDocuments(
          { [field]: values[field], ...(exceptId !== undefined && { _id: { $ne: exceptId } }) },
          { limit: 1 },
        ),
      ),
    );
    return fields.filter((_, index) => found[index] !== 0);
  }

  async insert(user: UserRecord): Promise<void> {
    await this.#users.insertOne(user);
  }

  update(id: string, changes: Partial<Omit<UserRecord, '_id'>>): Promise<StoredUser | null> {
    return this.#users.findOneAndUpdate(
      { _id: id },
      { $set: changes },
      { ...WITHOUT_HASH, returnDocument: 'after' },
    );
  }

  updateWithRole(
    id: string,
    changes: UserChanges,
  ): Promise<StoredUser | null | 'last-administrator'> {
    return this.#database.transaction(async (session) => {
      await this.#database.lock('administrators', session);
      const { role = 'administrator' } = changes;
      if (role !== 'administrator' && (await this.#isLastAdministrator(id, session))) {
        return 'last-administrator';
      }
      return this.#users.findOneAndUpdate(
        { _id: id },
        { $set: changes },
        { ...WITHOUT_HASH, returnDocument: 'after', session },
      );
    });
  }

  remove(id: string): Promise<'removed' | 'last-administrator'> {
    const { users, formerUsers, notifications, sessions, passwordResets } =
      this.#database.collections;
    return this.#database.transaction(async (session) => {
      // Without this, two administrators could leave at the same moment, each seeing the other.
      await this.#database.lock('administrators', session);
      const user = await users.findOne({ _id: id }, { session });
      if (!user) {
        return 'removed';
      }
      if (await this.#isLastAdministrator(id, session)) {
        return 'last-administrator';
      }
      const { name, department } = user;
      await formerUsers.insertOne({ _id: id, name, department }, { session });
      await notifications.deleteMany({ userId: id }, { session });
      await sessions.deleteMany({ userId: id }, { session });
      await passwordResets.deleteMany({ userId: id }, { session });
      await users.deleteOne({ _id: id }, { session });
      return 'removed';
    });
  }

  get #users() {
    return this.#database.collections.users;
  }

  /** Only reliable while the transaction holds the lock on administrators. */
  async #isLastAdministrator(id: string, session: ClientSession): Promise<boolean> {
    const administrators = await this.#users
      .find({ role: 'administrator' }, { session, projection: { _id: 1 } })
      .limit(2)
      .toArray();
    return administrators.length === 1 && administrators[0]?._id === id;
  }
}
