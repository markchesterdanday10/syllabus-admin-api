import { fileURLToPath } from 'node:url';
import express, { Router } from 'express';
import { readDocument } from './docs.utils.ts';

const PAGE = fileURLToPath(new URL('.', import.meta.resolve('swagger-ui-dist/index.html')));
const INITIALIZER = fileURLToPath(new URL('../../docs/swagger-initializer.js', import.meta.url));

/** A page that shows every address of the API and can try them. */
export function docsRoutes(): Router {
  const router = Router();

  // Read each time, so a change of the contract only needs a refresh.
  router.get('/openapi.json', (_req, res) => {
    res.json(readDocument());
  });

  router.get('/swagger-initializer.js', (_req, res) => {
    res.sendFile(INITIALIZER);
  });

  router.use(express.static(PAGE));

  return router;
}
