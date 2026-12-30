import { forbidden, notFound } from '../http/errors.ts';
import type { Department } from '../models.ts';
import type { StoredUser } from './user.ts';
import type { UserListQuery, UsersRepository } from './users.repository.ts';

export type UserService = ReturnType<typeof userService>;

/** For administrators and area chairs. The routes keep faculty out. */
export function userService(users: UsersRepository) {
  return {
    page: (reader: StoredUser, query: UserListQuery) =>
      users.page(query, readableDepartment(reader)),

    async get(reader: StoredUser, id: string): Promise<StoredUser> {
      const user = await users.find(id);
      if (!user) {
        throw notFound('User');
      }
      const within = readableDepartment(reader);
      if (within !== 'all' && within !== user.department) {
        throw forbidden();
      }
      return user;
    },
  };
}

/** Area chairs only see the people of their own department. */
function readableDepartment({ role, department }: StoredUser): Department | 'all' {
  return role === 'administrator' ? 'all' : department;
}
