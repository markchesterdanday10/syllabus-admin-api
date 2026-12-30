import { Router } from 'express';
import { listQuery, parseListQuery, toPage } from '../http/list-query.ts';
import { toSubject } from './subject.ts';
import type { SubjectService } from './subjects.service.ts';

const subjectList = listQuery({
  sorts: ['courseCode', 'title', 'creditUnits', 'createdAt'],
  direction: 'asc',
  filters: {},
});

export function subjectRoutes(subjects: SubjectService): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const query = parseListQuery(subjectList, req.query);
    res.json(toPage(query, await subjects.page(query), toSubject));
  });

  router.get('/:id', async (req, res) => {
    res.json(toSubject(await subjects.get(req.params.id)));
  });

  return router;
}
