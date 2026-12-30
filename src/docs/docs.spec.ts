import { beforeEach, describe, expect, it } from 'vitest';
import { createApi } from '../api.ts';
import { createApp } from '../app.ts';
import { createLogger } from '../logger.ts';
import { useDatabase } from '../testing/database.ts';
import { routesOf } from '../testing/routes.ts';
import { serve } from '../testing/serve.ts';
import { docsRoutes } from './docs.routes.ts';
import { NOT_BUILT, readDocument } from './docs.utils.ts';

const database = useDatabase();
const logger = createLogger({ production: true, logLevel: 'silent' });

const create = (parts: { docs?: ReturnType<typeof docsRoutes> } = {}) =>
  createApp({
    logger,
    trustedProxies: 0,
    api: createApi({
      config: { production: false, appUrl: 'https://panel.example.com' },
      database: database(),
      logger,
      mailer: { sendPasswordReset: () => Promise.resolve() },
    }),
    checkHealth: database().ping,
    ...parts,
  });

/** Every operation of the document, as `GET /api/users/{id}`, with its tag. */
const documented = Object.entries(readDocument().paths).flatMap(([path, item]) =>
  Object.entries(item)
    .filter(([method]) => ['get', 'post', 'put', 'patch', 'delete'].includes(method))
    .map(([method, operation]) => ({
      address: `${method.toUpperCase()} ${path === '/health' ? '' : '/api'}${path}`,
      tag: (operation as { tags: string[] }).tags[0] ?? '',
    })),
);

describe('the document', () => {
  it('has every address of the server, and says which ones are not built yet', () => {
    const notBuilt = documented.filter(({ tag }) => NOT_BUILT.includes(tag));
    // An address that is built but still marked as not built would be in this list twice.
    const expected = [...routesOf(create), ...notBuilt.map(({ address }) => address)];
    expect(documented.map(({ address }) => address).sort()).toEqual(expected.sort());
  });

  it('describes every tag', () => {
    const { tags } = readDocument();
    const names = tags.map(({ name }) => name);
    expect(new Set(documented.map(({ tag }) => tag))).toEqual(new Set(names));
    expect(names).toEqual(expect.arrayContaining(NOT_BUILT));
  });
});

describe('/docs', () => {
  let url: string;
  beforeEach(async () => {
    url = await serve(create({ docs: docsRoutes() }));
  });

  it('shows a page that reads the document of this server', async () => {
    const page = await fetch(`${url}/docs`);
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('swagger-ui-bundle.js');
    const initializer = await fetch(`${url}/docs/swagger-initializer.js`);
    expect(initializer.headers.get('content-type')).toContain('text/javascript');
    expect(await initializer.text()).toContain("url: './openapi.json'");
    const document = await fetch(`${url}/docs/openapi.json`);
    expect(await document.json()).toEqual(JSON.parse(JSON.stringify(readDocument())));
  });

  it('is only there when the server is told to show it', async () => {
    const hidden = await serve(create());
    for (const path of ['/docs', '/docs/', '/docs/openapi.json']) {
      expect((await fetch(hidden + path)).status).toBe(404);
    }
  });
});
