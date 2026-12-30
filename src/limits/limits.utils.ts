import { createHash } from 'node:crypto';
import type { RuleName } from './limits.types.ts';

/** Hashed, because `who` can be any text of any length that someone typed as their email. */
export function attemptKey(rule: RuleName, who: string): string {
  return `${rule}:${createHash('sha256').update(who).digest('base64url')}`;
}
