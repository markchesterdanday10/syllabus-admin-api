import type { StoredUser, User } from '../shared/users.types.ts';

export function toUser({
  _id,
  employeeId,
  name,
  email,
  department,
  role,
  createdAt,
}: StoredUser): User {
  return {
    id: _id,
    employeeId,
    name,
    email,
    department,
    role,
    createdAt: createdAt.toISOString(),
  };
}
