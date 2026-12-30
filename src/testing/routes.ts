import { type Express, Router } from 'express';
import { vi } from 'vitest';
import type { RouteHandler } from './testing.types.ts';

/**
 * Lists every address that an app answers, such as `GET /api/users/{id}`. Express does not say
 * where a router was added, so this notes it while `create` puts the app together.
 */
export function routesOf(create: () => Express): string[] {
  const use = vi.spyOn(Router.prototype as Router, 'use');
  try {
    const app = create();
    const prefixes = new Map<unknown, string>();
    for (const [path, ...handlers] of use.mock.calls as unknown[][]) {
      if (typeof path === 'string') {
        handlers.forEach((handler) => prefixes.set(handler, path));
      }
    }
    const list = ({ stack = [] }: RouteHandler, prefix: string): string[] =>
      stack.flatMap(({ route, handle }) => {
        if (!route) {
          return list(handle as RouteHandler, prefix + (prefixes.get(handle) ?? ''));
        }
        const path = (prefix + route.path).replace(/\/$/, '').replaceAll(/:(\w+)/g, '{$1}');
        const methods = new Set(route.stack.map(({ method }) => method.toUpperCase()));
        return [...methods].map((method) => `${method} ${path}`);
      });
    return list(app.router as RouteHandler, '');
  } finally {
    use.mockRestore();
  }
}
