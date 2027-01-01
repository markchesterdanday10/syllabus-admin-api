import { Router } from 'express';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from './app.ts';
import { createLogger } from './shared/utils/logger.ts';
import { conflict, tooManyRequests } from './shared/errors.utils.ts';
import { serve } from './testing/serve.utils.ts';

let log: string;
let url: string;
let checkHealth: () => Promise<void>;

beforeEach(async () => {
  log = '';
  checkHealth = () => Promise.resolve();
  const logger = createLogger(
    { production: true, logLevel: 'info' },
    { write: (line) => (log += line) },
  );
  const api = Router();
  api.get('/things/:id', (req, res) => res.json({ id: req.params.id }));
  api.post('/echo', (req, res) => res.json({ body: (req.body as unknown) ?? 'none' }));
  api.get('/conflict', () => {
    throw conflict('Already used.', { title: 'Already used.' });
  });
  api.get('/limited', () => {
    throw tooManyRequests(61);
  });
  api.get('/bug', async () => {
    await Promise.reject(new Error('secret detail'));
  });
  url = await serve(
    createApp({ logger, trustedProxies: 0, api, checkHealth: () => checkHealth() }),
  );
});

describe('errors', () => {
  it('answers an unknown address with the error body of the contract', async () => {
    for (const path of ['/api/nothing', '/nothing', '/api/things/%zz']) {
      const response = await fetch(url + path);
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ code: 'not-found', message: 'Page not found.' });
    }
  });

  it('passes on errors that are meant for the client', async () => {
    const response = await fetch(`${url}/api/conflict`);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      code: 'conflict',
      message: 'Already used.',
      fieldErrors: { title: 'Already used.' },
    });
    expect(log).not.toContain('Request failed');
  });

  it('says how long to wait after too many attempts', async () => {
    const response = await fetch(`${url}/api/limited`);
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('61');
    expect(await response.json()).toEqual({
      code: 'too-many-requests',
      message: 'Too many attempts. Try again in 2 minutes.',
    });
  });

  it('logs unexpected errors but does not show them to the client', async () => {
    const response = await fetch(`${url}/api/bug`);
    expect(response.status).toBe(500);
    const body = await response.text();
    expect(JSON.parse(body)).toMatchObject({ code: 'internal-error' });
    expect(body).not.toContain('secret detail');
    expect(log).toContain('secret detail');
  });
});

describe('request bodies', () => {
  const post = (body: string, type = 'application/json') =>
    fetch(`${url}/api/echo`, { method: 'POST', body, headers: { 'Content-Type': type } });

  it('reads JSON', async () => {
    expect(await (await post('{"title":"A"}')).json()).toEqual({ body: { title: 'A' } });
  });

  it('leaves out bodies that are not JSON, so the route can report them', async () => {
    expect(await (await post('{"title":')).json()).toEqual({ body: 'none' });
    expect(await (await post('{"title":"A"}', 'text/plain')).json()).toEqual({ body: 'none' });
  });

  it('refuses bodies that are too large', async () => {
    const response = await post(JSON.stringify('a'.repeat(200_000)));
    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ code: 'validation-failed' });
  });
});

describe('/health', () => {
  it('reports whether the server can do its work', async () => {
    expect((await fetch(`${url}/health`)).status).toBe(200);
    checkHealth = () => Promise.reject(new Error('No database'));
    const response = await fetch(`${url}/health`);
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('No database');
  });
});

describe('every response', () => {
  it('is not stored by browsers or proxies', async () => {
    const { headers } = await fetch(`${url}/api/things/1`);
    expect(headers.get('cache-control')).toBe('no-store');
    expect(headers.get('etag')).toBeNull();
    expect(headers.get('x-powered-by')).toBeNull();
    expect(headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('is logged without the query, which can hold names', async () => {
    await (await fetch(`${url}/api/things/1?search=rowan`)).text();
    await expect.poll(() => log).toContain('/api/things/1');
    expect(JSON.parse(log)).toMatchObject({ method: 'GET', status: 200 });
    expect(log).not.toContain('rowan');
  });
});
