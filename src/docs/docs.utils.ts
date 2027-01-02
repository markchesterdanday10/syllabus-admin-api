import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import type { ApiDocument } from './docs.types.ts';

/** The contract describes the finished API. These parts of it do not work yet. */
export const NOT_BUILT = ['Syllabi', 'Notifications', 'Dashboard'];

const HOW_TO_TRY = `
Run \`POST /auth/login\` first, or \`POST /auth/signup\` to create a faculty account. The browser then
stays logged in, and the other requests on this page use that account.
`;

/** The contract, with what is only true for this server. */
export function readDocument(): ApiDocument {
  const contract = new URL('../../docs/openapi.yaml', import.meta.url);
  const { info, tags, ...rest } = parse(readFileSync(contract, 'utf8')) as ApiDocument;
  return {
    ...rest,
    info: { ...info, description: `## Try it out\n${HOW_TO_TRY}\n${info.description}` },
    tags: tags.map(({ name, description }) => ({
      name,
      description: NOT_BUILT.includes(name) ? `**Not built yet.** ${description}` : description,
    })),
  };
}
