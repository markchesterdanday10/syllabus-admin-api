import type { attemptLimiter } from '../limits/attempt-limiter.ts';

export type AttemptLimiter = ReturnType<typeof attemptLimiter>;
