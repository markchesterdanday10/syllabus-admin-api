import { Ajv2020 } from 'ajv/dist/2020.js';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

interface Schema {
  $ref?: string;
  enum?: string[];
  properties?: Record<string, Schema>;
  additionalProperties?: unknown;
  examples?: unknown[];
}
interface Response {
  $ref?: string;
  content?: { 'application/json': { schema: Schema } };
}
interface Contract {
  paths: Record<string, Record<string, { responses: Record<string, Response> } | undefined>>;
  components: { schemas: Record<string, Schema>; responses: Record<string, Response> };
}

export const contract = parse(
  readFileSync(new URL('../../docs/openapi.yaml', import.meta.url), 'utf8'),
) as Contract;

// The contract allows fields it does not name. The API must not send any: one could be private.
for (const schema of Object.values(contract.components.schemas)) {
  if (schema.properties) {
    schema.additionalProperties ??= false;
  }
}

const ajv = new Ajv2020({ strict: false, allErrors: true });
ajv.addFormat('date-time', /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/);
ajv.addFormat('date', /^\d{4}-\d{2}-\d{2}$/);
ajv.addFormat('email', /^[^\s@]+@[^\s@]+$/);
ajv.addFormat('password', true);
ajv.addSchema(contract, 'contract');

/** Lists what is wrong with a value, by the name of its schema. Empty when nothing is. */
export function schemaProblems(name: string, value: unknown): string[] {
  return problems(`#/components/schemas/${name}`, value);
}

/** Lists how an answer differs from the contract. `path` is relative to `/api`. */
export function responseProblems(
  method: string,
  path: string,
  status: number,
  body: unknown,
): string[] {
  const operation = findOperation(method, path);
  if (!operation) {
    return [`The contract has no ${method} ${path}.`];
  }
  const documented = operation.responses[status];
  if (!documented) {
    return [`The contract has no status ${status} for ${method} ${path}.`];
  }
  const name = documented.$ref?.split('/').at(-1);
  const response = name === undefined ? documented : contract.components.responses[name];
  const schema = response?.content?.['application/json'].schema;
  if (!schema) {
    return body === undefined ? [] : [`Status ${status} must not have a body.`];
  }
  return schema.$ref ? problems(schema.$ref, body) : validate(withFullRefs(schema), body);
}

function findOperation(method: string, path: string) {
  const [pathname = ''] = path.split('?');
  // Fixed addresses first, so `/notifications/read-all` is never taken for an ID.
  const templates = Object.keys(contract.paths).sort(
    (a, b) => Number(a.includes('{')) - Number(b.includes('{')),
  );
  const template = templates.find((candidate) =>
    new RegExp(`^${candidate.replaceAll(/\{\w+\}/g, '[^/]+')}$`).test(pathname),
  );
  return template === undefined ? undefined : contract.paths[template]?.[method.toLowerCase()];
}

function problems(ref: string, value: unknown): string[] {
  return validate({ $ref: `contract${ref}` }, value);
}

/** Lists are described in place, so their references start at the contract rather than here. */
function withFullRefs(schema: Schema): Schema {
  return JSON.parse(JSON.stringify(schema).replaceAll('"#/', '"contract#/')) as Schema;
}

function validate(schema: object, value: unknown): string[] {
  if (ajv.validate(schema, value)) {
    return [];
  }
  return (ajv.errors ?? []).map(({ instancePath, message = '', params }) =>
    [instancePath || 'body', message, JSON.stringify(params)].join(' '),
  );
}
