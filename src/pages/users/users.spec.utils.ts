import type { Page } from '../../shared/list-query.types.ts';
import type { User } from '../../shared/users.types.ts';
import type { ApiClient } from '../../testing/api-client.ts';

export const listUsers = async (client: ApiClient, query = '') =>
  (await client.send<Page<User>>('GET', `/users?pageSize=100${query}`)).body;

export const listUserNames = async (client: ApiClient, query: string) =>
  (await listUsers(client, query)).items.map(({ name }) => name);
