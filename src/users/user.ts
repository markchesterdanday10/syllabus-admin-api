import type { UserRecord } from '../db/records.ts';
import type { Department, Role } from '../models.ts';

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
