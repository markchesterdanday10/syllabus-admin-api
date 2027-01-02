import { notFound } from '../../shared/errors.utils.ts';
import type { Department } from '../../shared/models.types.ts';
import type { StoredUser } from '../../shared/users.types.ts';

export function existingUser(user: StoredUser | null): StoredUser {
  if (!user) {
    throw notFound('User');
  }
  return user;
}

/** Area chairs only see the people of their own department. */
export function readableDepartment({ role, department }: StoredUser): Department | 'all' {
  return role === 'administrator' ? 'all' : department;
}
