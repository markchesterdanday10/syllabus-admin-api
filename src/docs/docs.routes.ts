import { fileURLToPath } from 'node:url';
import express, { type RequestHandler, Router } from 'express';
import { readDocument } from './docs.utils.ts';

const PAGE = fileURLToPath(new URL('.', import.meta.resolve('swagger-ui-dist/index.html')));
const INITIALIZER = fileURLToPath(new URL('../../docs/swagger-initializer.js', import.meta.url));

/** A page that shows every address of the API and can try them. */
export class DocsRoutes {
  readonly router = Router();

  constructor() {
    this.router.get('/openapi.json', this.#sendDocument);
    this.router.get('/swagger-initializer.js', this.#sendInitializer);
    this.router.use(express.static(PAGE));
  }

  /** Read each time, so a change of the contract only needs a refresh. */
  readonly #sendDocument: RequestHandler = (_req, res) => {
    res.json(readDocument());
  };

  readonly #sendInitializer: RequestHandler = (_req, res) => {
    res.sendFile(INITIALIZER);
  };
}
