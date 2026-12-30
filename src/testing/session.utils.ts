import type { SessionBody } from '../shared/auth.types.ts';
import type { ApiClient } from './api-client.ts';

export const getSession = (client: ApiClient) => client.send<SessionBody>('GET', '/auth/session');
