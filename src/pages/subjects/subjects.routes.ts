import { Router } from 'express';
import { z } from 'zod';
import { listQuery, parseListQuery, toPage } from '../../shared/list-query.utils.ts';
import { parseBody, text } from '../../shared/request-values.utils.ts';
import type { SessionGuard } from '../auth/session-guard.ts';
import type { SubjectService } from './subjects.types.ts';
import { toSubject } from './subjects.utils.ts';

const subjectList = listQuery({
  sorts: ['courseCode', 'title', 'creditUnits', 'createdAt'],
  direction: 'asc',
  filters: {},
});

const BAD_CREDIT_UNITS = 'Use a number from 0.5 to 12 in steps of 0.5.';

const subjectBody = z.object({
  courseCode: text(20),
  title: text(200),
  description: text(5000),
  creditUnits: z
    .number(BAD_CREDIT_UNITS)
    .refine((units) => units > 0 && units <= 12 && Number.isInteger(units * 2), BAD_CREDIT_UNITS),
});

export function subjectRoutes(subjects: SubjectService, guard: SessionGuard): Router {
  const router = Router();
  const administrator = guard.requireRole('administrator');

  router.get('/', async (req, res) => {
    const query = parseListQuery(subjectList, req.query);
    res.json(toPage(query, await subjects.page(query), toSubject));
  });

  router.get('/:id', async (req, res) => {
    res.json(toSubject(await subjects.get(req.params.id)));
  });

  router.post('/', administrator, async (req, res) => {
    const subject = await subjects.create(parseBody(subjectBody, req.body));
    res.status(201).json(toSubject(subject));
  });

  router.put('/:id', administrator, async (req, res) => {
    const { _id } = await subjects.get(req.params.id);
    res.json(toSubject(await subjects.replace(_id, parseBody(subjectBody, req.body))));
  });

  router.delete('/:id', administrator, async (req, res) => {
    await subjects.remove(req.params.id);
    res.status(204).end();
  });

  return router;
}
