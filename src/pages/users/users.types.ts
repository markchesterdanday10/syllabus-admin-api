import type { ListQuery } from '../../shared/list-query.types.ts';
import type { Department, Role } from '../../shared/models.types.ts';
import type { UserRecord } from '../../shared/records.types.ts';
import type { userService } from './users.service.ts';

/** What administrators can change about anyone. */
export type UserChanges = Partial<Pick<UserRecord, 'employeeId' | 'name' | 'department' | 'role'>>;

export interface UserListQuery extends ListQuery {
  department?: Department | undefined;
  role?: Role | undefined;
}

export type UserService = ReturnType<typeof userService>;
