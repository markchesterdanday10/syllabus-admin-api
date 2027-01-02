import type { passwordResetsRepository } from '../pages/auth/password-resets.repository.ts';
import type { sessionGuard } from '../pages/auth/session-guard.ts';
import type { StoredUser, User } from './users.types.ts';

export interface CurrentSession {
  id: string;
  user: StoredUser;
}

export type SessionGuard = ReturnType<typeof sessionGuard>;

export type PasswordResetsRepository = ReturnType<typeof passwordResetsRepository>;

export interface SessionBody {
  user: User;
}
