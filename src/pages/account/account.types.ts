import type { AttemptLimiter } from '../../limits/attempt-limiter.ts';
import type { PasswordResetsStore } from '../../shared/auth.types.ts';
import type { Department } from '../../shared/models.types.ts';
import type { UsersStore } from '../../shared/users.types.ts';
import type { Sessions } from '../auth/sessions.ts';
import type { UniqueUsers } from '../users/unique-users.ts';

export interface AccountParts {
  users: UsersStore;
  uniqueUsers: UniqueUsers;
  resets: PasswordResetsStore;
  sessions: Sessions;
  limiter: AttemptLimiter;
}

export interface ProfileChanges {
  employeeId?: string | undefined;
  name?: string | undefined;
  department?: Department | undefined;
}
