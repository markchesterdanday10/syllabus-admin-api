import type { AttemptLimiter } from '../../limits/attempt-limiter.ts';
import type { PasswordResetsRepository } from '../../shared/auth.types.ts';
import type { Mailer } from '../../shared/mail.types.ts';
import type { Department } from '../../shared/models.types.ts';
import type { SessionRecord } from '../../shared/records.types.ts';
import type { UsersStore } from '../../shared/users.types.ts';
import type { authService } from './auth.service.ts';
import type { passwordResetService } from './password-reset.service.ts';
import type { Sessions } from './sessions.ts';

export interface Credentials {
  email: string;
  password: string;
}

export interface NewAccount extends Credentials {
  employeeId: string;
  name: string;
  department: Department;
}

export type AuthService = ReturnType<typeof authService>;

export interface PasswordResetParts {
  users: UsersStore;
  resets: PasswordResetsRepository;
  sessions: Sessions;
  limiter: AttemptLimiter;
  mailer: Mailer;
  /** Where the frontend is. Never taken from the request, which could name another site. */
  appUrl: string;
}

export type PasswordResetService = ReturnType<typeof passwordResetService>;

export interface SessionsStore {
  insert(session: SessionRecord): Promise<void>;
  /** Returns null for a session that has ended. */
  findCurrent(id: string): Promise<SessionRecord | null>;
  /** Never moves the end to an earlier time. */
  extend(id: string, expiresAt: Date): Promise<void>;
  remove(id: string): Promise<void>;
  removeAllOf(userId: string, exceptId?: string): Promise<void>;
}
