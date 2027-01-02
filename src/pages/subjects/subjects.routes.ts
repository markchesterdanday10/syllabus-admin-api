import { type RequestHandler, Router } from 'express';
import { z } from 'zod';
import { listQuery, parseListQuery, toPage } from '../../shared/list-query.utils.ts';
import { parseBody, text } from '../../shared/request-values.utils.ts';
import type { SessionGuard } from '../auth/session-guard.ts';
import type { SubjectService } from './subjects.service.ts';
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

export class SubjectRoutes {
  readonly router = Router();
  readonly #subjects: SubjectService;

  constructor(subjects: SubjectService, guard: SessionGuard) {
    this.#subjects = subjects;
    const administrator = guard.requireRole('administrator');
    this.router.get('/', this.#list);
    this.router.get('/:id', this.#read);
    this.router.post('/', administrator, this.#create);
    this.router.put('/:id', administrator, this.#replace);
    this.router.delete('/:id', administrator, this.#remove);
  }

  readonly #list: RequestHandler = async (req, res) => {
    const query = parseListQuery(subjectList, req.query);
    res.json(toPage(query, await this.#subjects.page(query), toSubject));
  };

  readonly #read: RequestHandler<{ id: string }> = async (req, res) => {
    res.json(toSubject(await this.#subjects.get(req.params.id)));
  };

  readonly #create: RequestHandler = async (req, res) => {
    const subject = await this.#subjects.create(parseBody(subjectBody, req.body));
    res.status(201).json(toSubject(subject));
  };

  readonly #replace: RequestHandler<{ id: string }> = async (req, res) => {
    const { _id } = await this.#subjects.get(req.params.id);
    const values = parseBody(subjectBody, req.body);
    res.json(toSubject(await this.#subjects.replace(_id, values)));
  };

  readonly #remove: RequestHandler<{ id: string }> = async (req, res) => {
    await this.#subjects.remove(req.params.id);
    res.status(204).end();
  };
}
