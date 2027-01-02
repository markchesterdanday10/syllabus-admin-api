import { conflict, forbidden } from '../../shared/errors.utils.ts';
import type { StoredUser, UsersStore } from '../../shared/users.types.ts';
import type { UniqueUsers } from './unique-users.ts';
import type { UserChanges, UserListQuery } from './users.types.ts';
import { existingUser, readableDepartment } from './users.utils.ts';

/** For administrators and area chairs. The routes keep faculty out. */
export function userService(users: UsersStore, uniqueUsers: UniqueUsers) {
  return {
    page: (reader: StoredUser, query: UserListQuery) =>
      users.page(query, readableDepartment(reader)),

    async get(reader: StoredUser, id: string): Promise<StoredUser> {
      const user = existingUser(await users.find(id));
      const within = readableDepartment(reader);
      if (within !== 'all' && within !== user.department) {
        throw forbidden();
      }
      return user;
    },

    async change(id: string, changes: UserChanges): Promise<StoredUser> {
      const { employeeId } = changes;
      const save = () => users.updateWithRole(id, changes);
      const result = await uniqueUsers.save({ employeeId }, save, id);
      if (result === 'last-administrator') {
        const message = 'The last administrator cannot be given another role.';
        throw conflict(message, { role: message });
      }
      return existingUser(result);
    },
  };
}
