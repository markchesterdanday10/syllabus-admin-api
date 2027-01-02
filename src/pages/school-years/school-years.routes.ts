import { type RequestHandler, Router } from 'express';
import { z } from 'zod';
import { SCHOOL_YEAR_STATUSES } from '../../models.ts';
import { listQuery, parseListQuery, toPage } from '../../shared/list-query.utils.ts';
import { calendarDate, oneOf, parseBody } from '../../shared/request-values.utils.ts';
import type { SessionGuard } from '../auth/session-guard.ts';
import type { SchoolYearService } from './school-years.service.ts';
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

export class SchoolYearRoutes {
  readonly router = Router();
  readonly #schoolYears: SchoolYearService;

  constructor(schoolYears: SchoolYearService, guard: SessionGuard) {
    this.#schoolYears = schoolYears;
    const administrator = guard.requireRole('administrator');
    this.router.get('/', this.#list);
    this.router.get('/:id', this.#read);
    this.router.post('/', administrator, this.#create);
    this.router.put('/:id', administrator, this.#replace);
    this.router.delete('/:id', administrator, this.#remove);
  }

  readonly #list: RequestHandler = async (req, res) => {
    const query = parseListQuery(schoolYearList, req.query);
    res.json(toPage(query, await this.#schoolYears.page(query), toSchoolYear));
  };

  readonly #read: RequestHandler<{ id: string }> = async (req, res) => {
    res.json(toSchoolYear(await this.#schoolYears.get(req.params.id)));
  };

  readonly #create: RequestHandler = async (req, res) => {
    const schoolYear = await this.#schoolYears.create(parseBody(schoolYearBody, req.body));
    res.status(201).json(toSchoolYear(schoolYear));
  };

  readonly #replace: RequestHandler<{ id: string }> = async (req, res) => {
    const { _id } = await this.#schoolYears.get(req.params.id);
    const values = parseBody(schoolYearBody, req.body);
    res.json(toSchoolYear(await this.#schoolYears.replace(_id, values)));
  };

  readonly #remove: RequestHandler<{ id: string }> = async (req, res) => {
    await this.#schoolYears.remove(req.params.id);
    res.status(204).end();
  };
}
