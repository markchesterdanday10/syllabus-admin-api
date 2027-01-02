import type { UserChanges, UserListQuery } from '../pages/users/users.types.ts';
import type { FoundPage } from './database.types.ts';
import type { Department, Role } from './models.types.ts';
import type { UserRecord } from './records.types.ts';

/** Everything but the password hash, so the hash cannot end up in a response by accident. */
export type StoredUser = Omit<UserRecord, 'passwordHash'>;

export interface User {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  department: Department;
  role: Role;
  createdAt: string;
}

/** What no two accounts may share. */
export type UniqueValues = Partial<Pick<UserRecord, 'email' | 'employeeId'>>;

export interface UsersStore {
  find(id: string): Promise<StoredUser | null>;
  findByEmail(email: string): Promise<StoredUser | null>;
  /** `within` limits the list whatever the query asks for. */
  page(query: UserListQuery, within: Department | 'all'): Promise<FoundPage<StoredUser>>;
  /** Only for comparing a password. */
  findWithHash(by: { _id: string } | { email: string }): Promise<UserRecord | null>;
  /** Which of the values another account already uses. */
  findTaken(values: UniqueValues, exceptId?: string): Promise<(keyof UniqueValues)[]>;
  insert(user: UserRecord): Promise<void>;
  /** Returns the changed account, or null if it no longer exists. Not for taking a role away. */
  update(id: string, changes: Partial<Omit<UserRecord, '_id'>>): Promise<StoredUser | null>;
  /** Like `update`, but the last administrator cannot get another role. */
  updateWithRole(
    id: string,
    changes: UserChanges,
  ): Promise<StoredUser | null | 'last-administrator'>;
  /**
   * Deletes the account with everything private in it. Its name stays, because syllabi and
   * comments show it. The last administrator is kept.
   */
  remove(id: string): Promise<'removed' | 'last-administrator'>;
}
