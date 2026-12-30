import { Router } from 'express';
import { listQuery, parseListQuery, toPage } from '../http/list-query.ts';
import { oneOf } from '../http/request-values.ts';
import { SCHOOL_YEAR_STATUSES } from '../models.ts';
import { toSchoolYear } from './school-year.ts';
import type { SchoolYearService } from './school-years.service.ts';

const schoolYearList = listQuery({
  sorts: ['startDate', 'title', 'createdAt'],
  direction: 'desc',
  filters: { status: oneOf(SCHOOL_YEAR_STATUSES) },
});

export function schoolYearRoutes(schoolYears: SchoolYearService): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const query = parseListQuery(schoolYearList, req.query);
    res.json(toPage(query, await schoolYears.page(query), toSchoolYear));
  });

  router.get('/:id', async (req, res) => {
    res.json(toSchoolYear(await schoolYears.get(req.params.id)));
  });

  return router;
}
