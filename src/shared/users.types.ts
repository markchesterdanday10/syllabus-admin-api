import type { usersRepository } from '../pages/users/users.repository.ts';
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

export type UsersRepository = ReturnType<typeof usersRepository>;
