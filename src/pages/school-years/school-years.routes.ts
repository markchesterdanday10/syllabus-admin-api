import { Router } from 'express';
import { z } from 'zod';
import { SCHOOL_YEAR_STATUSES } from '../../models.ts';
import { listQuery, parseListQuery, toPage } from '../../shared/list-query.utils.ts';
import { calendarDate, oneOf, parseBody } from '../../shared/request-values.utils.ts';
import type { SessionGuard } from '../auth/session-guard.ts';
import type { SchoolYearService } from './school-years.types.ts';
import { toSchoolYear } from './school-years.utils.ts';

const schoolYearList = listQuery({
  sorts: ['startDate', 'title', 'createdAt'],
  direction: 'desc',
  filters: { status: oneOf(SCHOOL_YEAR_STATUSES) },
});

const schoolYearBody = z.object({
  startDate: calendarDate,
  endDate: calendarDate,
  status: oneOf(SCHOOL_YEAR_STATUSES),
});

export function schoolYearRoutes(schoolYears: SchoolYearService, guard: SessionGuard): Router {
  const router = Router();
  const administrator = guard.requireRole('administrator');

  router.get('/', async (req, res) => {
    const query = parseListQuery(schoolYearList, req.query);
    res.json(toPage(query, await schoolYears.page(query), toSchoolYear));
  });

  router.get('/:id', async (req, res) => {
    res.json(toSchoolYear(await schoolYears.get(req.params.id)));
  });

  router.post('/', administrator, async (req, res) => {
    const schoolYear = await schoolYears.create(parseBody(schoolYearBody, req.body));
    res.status(201).json(toSchoolYear(schoolYear));
  });

  router.put('/:id', administrator, async (req, res) => {
    const { _id } = await schoolYears.get(req.params.id);
    const values = parseBody(schoolYearBody, req.body);
    res.json(toSchoolYear(await schoolYears.replace(_id, values)));
  });

  router.delete('/:id', administrator, async (req, res) => {
    await schoolYears.remove(req.params.id);
    res.status(204).end();
  });

  return router;
}
