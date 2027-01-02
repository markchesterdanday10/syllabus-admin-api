import { type RequestHandler, Router } from 'express';
import { z } from 'zod';
import { DEPARTMENTS, ROLES } from '../../models.ts';
import { listQuery, parseListQuery, toPage } from '../../shared/list-query.utils.ts';
import { oneOf, parseChanges } from '../../shared/request-values.utils.ts';
import { currentUser } from '../../shared/session.utils.ts';
import { toSyllabus } from '../../shared/syllabi.utils.ts';
import { toUser } from '../../shared/users.utils.ts';
import type { SessionGuard } from '../auth/session-guard.ts';
import type { SyllabusService } from '../syllabi/syllabi.service.ts';
import { syllabusList } from '../syllabi/syllabus-list.ts';
import { profileFields } from './user-fields.ts';
import type { UserService } from './users.service.ts';

const userList = listQuery({
  sorts: ['name', 'employeeId', 'department', 'role', 'createdAt'],
  direction: 'asc',
  filters: { department: oneOf(DEPARTMENTS), role: oneOf(ROLES) },
});

const userBody = z.object({ ...profileFields, role: oneOf(ROLES) });

export class UserRoutes {
  readonly router = Router();
  readonly #users: UserService;
  readonly #syllabi: SyllabusService;

  constructor(users: UserService, syllabi: SyllabusService, guard: SessionGuard) {
    this.#users = users;
    this.#syllabi = syllabi;
    const readers = guard.requireRole('administrator', 'area-chair');
    this.router.get('/', readers, this.#list);
    this.router.get('/:id', readers, this.#read);
    this.router.get('/:id/syllabi', readers, this.#listSyllabi);
    this.router.patch('/:id', guard.requireRole('administrator'), this.#change);
  }

  readonly #list: RequestHandler = async (req, res) => {
    const query = parseListQuery(userList, req.query);
    res.json(toPage(query, await this.#users.page(currentUser(res), query), toUser));
  };

  readonly #read: RequestHandler<{ id: string }> = async (req, res) => {
    res.json(toUser(await this.#users.get(currentUser(res), req.params.id)));
  };

  readonly #listSyllabi: RequestHandler<{ id: string }> = async (req, res) => {
    const { _id: authorId } = await this.#users.get(currentUser(res), req.params.id);
    const query = parseListQuery(syllabusList, req.query);
    res.json(toPage(query, await this.#syllabi.pageOf(authorId, query), toSyllabus));
  };

  readonly #change: RequestHandler<{ id: string }> = async (req, res) => {
    const { _id } = await this.#users.get(currentUser(res), req.params.id);
    res.json(toUser(await this.#users.change(_id, parseChanges(userBody, req.body))));
  };
}
