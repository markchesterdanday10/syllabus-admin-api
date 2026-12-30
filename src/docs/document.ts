import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

interface Tag {
  name: string;
  description: string;
}
interface Operation {
  tags: string[];
}
export interface ApiDocument {
  info: { description: string };
  tags: Tag[];
  /** Operations by method, next to fields such as `parameters`. */
  paths: Record<string, Record<string, unknown> & { get?: Operation }>;
  components: { schemas: Record<string, { examples?: unknown[] }> };
}

/** The contract describes the finished API. These parts of it do not work yet. */
export const NOT_BUILT = ['Syllabi', 'Notifications', 'Dashboard'];

const HOW_TO_TRY = `
Run \`POST /auth/login\` first. The browser then stays logged in, and the other requests on this page
use that account. The example is the administrator that \`pnpm seed\` creates. Use \`chair@example.com\`
or \`faculty@example.com\` with the same password to see what the other roles may do.
`;

/** Outside `/api`, so the frontend's contract does not have it. */
const HEALTH = {
  servers: [{ url: '/' }],
  get: {
    operationId: 'checkHealth',
    tags: ['Server'],
    summary: 'Check the server',
    description: 'For the hosting platform. Needs no session.',
    security: [],
    responses: {
      '200': {
        description: 'The server and its database work.',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['status'],
              properties: { status: { type: 'string', enum: ['ok'] } },
            },
          },
        },
      },
      '500': { $ref: '#/components/responses/InternalError' },
    },
  },
};

/** The contract, with what is only true for this server. */
export function readDocument(): ApiDocument {
  const contract = new URL('../../docs/openapi.yaml', import.meta.url);
  const { info, tags, paths, components, ...rest } = parse(
    readFileSync(contract, 'utf8'),
  ) as ApiDocument;
  return {
    ...rest,
    info: { ...info, description: `## Try it out\n${HOW_TO_TRY}\n${info.description}` },
    tags: [
      ...tags.map(({ name, description }) => ({
        name,
        description: NOT_BUILT.includes(name) ? `**Not built yet.** ${description}` : description,
      })),
      { name: 'Server', description: 'The server itself.' },
    ],
    paths: { ...paths, '/health': HEALTH },
    components: {
      ...components,
      schemas: {
        ...components.schemas,
        LoginRequest: {
          ...components.schemas.LoginRequest,
          examples: [{ email: 'admin@example.com', password: 'password123' }],
        },
      },
    },
  };
}
