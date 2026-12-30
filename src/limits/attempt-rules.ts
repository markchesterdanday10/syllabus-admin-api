import type { AttemptRule } from './limits.types.ts';

/**
 * The limits per network are high, because a whole campus can share one address. They slow down
 * trying one password on many accounts, which the limits per account do not notice.
 */
export const ATTEMPT_RULES = {
  'login:email': { limit: 5, waitMinutes: 15 },
  'login:network': { limit: 100, waitMinutes: 15 },
  /** Where a signed-in user confirms their password. */
  'confirm:user': { limit: 5, waitMinutes: 15 },
  'signup:network': { limit: 50, waitMinutes: 60 },
  'reset:email': { limit: 3, waitMinutes: 60 },
  'reset:network': { limit: 50, waitMinutes: 60 },
} satisfies Record<string, AttemptRule>;
