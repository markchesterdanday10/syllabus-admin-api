import type { PasswordResetRecord } from './records.types.ts';
import type { StoredUser, User } from './users.types.ts';

export interface CurrentSession {
  id: string;
  user: StoredUser;
}

export interface PasswordResetsStore {
  insert(reset: PasswordResetRecord): Promise<void>;
  /**
   * Removes and returns the reset in one step, so that a link works only once. Returns null for one
   * that has expired.
   */
  take(id: string): Promise<PasswordResetRecord | null>;
  removeAllOf(userId: string): Promise<void>;
}

export interface SessionBody {
  user: User;
}
