import { conflict, forbidden, notFound } from '../http/errors.ts';
import type { Department } from '../models.ts';
import { saveUniqueUser } from './unique-user.ts';
import type { StoredUser } from './user.ts';
import type { UserChanges, UserListQuery, UsersRepository } from './users.repository.ts';

export type UserService = ReturnType<typeof userService>;

/** For administrators and area chairs. The routes keep faculty out. */
export function userService(users: UsersRepository) {
  return {
    page: (reader: StoredUser, query: UserListQuery) =>
      users.page(query, readableDepartment(reader)),

    async get(reader: StoredUser, id: string): Promise<StoredUser> {
      const user = existing(await users.find(id));
      const within = readableDepartment(reader);
      if (within !== 'all' && within !== user.department) {
        throw forbidden();
      }
      return user;
    },

    async change(id: string, changes: UserChanges): Promise<StoredUser> {
      const { employeeId } = changes;
      const save = () => users.updateWithRole(id, changes);
      const result = await saveUniqueUser(users, { employeeId }, save, id);
      if (result === 'last-administrator') {
        const message = 'The last administrator cannot be given another role.';
        throw conflict(message, { role: message });
      }
      return existing(result);
    },
  };
}

function existing(user: StoredUser | null): StoredUser {
  if (!user) {
    throw notFound('User');
  }
  return user;
}

/** Area chairs only see the people of their own department. */
function readableDepartment({ role, department }: StoredUser): Department | 'all' {
  return role === 'administrator' ? 'all' : department;
}
