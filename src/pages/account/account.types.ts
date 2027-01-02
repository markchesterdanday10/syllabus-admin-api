import type { AttemptLimiter } from '../../limits/attempt-limiter.ts';
import type { PasswordResetsRepository, Sessions } from '../../shared/auth.types.ts';
import type { Department } from '../../shared/models.types.ts';
import type { UsersRepository } from '../../shared/users.types.ts';
import type { accountService } from './account.service.ts';

export interface AccountParts {
  users: UsersRepository;
  resets: PasswordResetsRepository;
  sessions: Sessions;
  limiter: AttemptLimiter;
  superAdmins: string[];
}

export interface ProfileChanges {
  employeeId?: string | undefined;
  name?: string | undefined;
  department?: Department | undefined;
}

export type AccountService = ReturnType<typeof accountService>;
