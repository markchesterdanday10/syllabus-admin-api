import { unauthenticated } from '../../shared/errors.utils.ts';
import type { StoredUser } from '../../shared/users.types.ts';

/** The account can be deleted in another tab while a request is being handled. */
export function existingAccount(user: StoredUser | null): StoredUser {
  if (!user) {
    throw unauthenticated();
  }
  return user;
}
