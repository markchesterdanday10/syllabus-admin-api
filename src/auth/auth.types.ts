import type { PasswordResetsRepository, Sessions } from '../shared/auth.types.ts';
import type { AttemptLimiter } from '../shared/limits.types.ts';
import type { Mailer } from '../shared/mail.types.ts';
import type { Department } from '../shared/models.types.ts';
import type { User, UsersRepository } from '../shared/users.types.ts';
import type { authService } from './auth.service.ts';
import type { passwordResetService } from './password-reset.service.ts';
import type { sessionsRepository } from './sessions.repository.ts';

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
  users: UsersRepository;
  resets: PasswordResetsRepository;
  sessions: Sessions;
  limiter: AttemptLimiter;
  mailer: Mailer;
  /** Where the frontend is. Never taken from the request, which could name another site. */
  appUrl: string;
}

export type PasswordResetService = ReturnType<typeof passwordResetService>;

export type SessionsRepository = ReturnType<typeof sessionsRepository>;

export interface SessionBody {
  user: User;
}
