import { Router } from 'express';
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
import type { UserService } from './users.types.ts';

const userList = listQuery({
  sorts: ['name', 'employeeId', 'department', 'role', 'createdAt'],
  direction: 'asc',
  filters: { department: oneOf(DEPARTMENTS), role: oneOf(ROLES) },
});

const userBody = z.object({ ...profileFields, role: oneOf(ROLES) });

export function userRoutes(
  users: UserService,
  syllabi: SyllabusService,
  guard: SessionGuard,
): Router {
  const router = Router();
  const readers = guard.requireRole('administrator', 'area-chair');

  router.get('/', readers, async (req, res) => {
    const query = parseListQuery(userList, req.query);
    res.json(toPage(query, await users.page(currentUser(res), query), toUser));
  });

  router.get('/:id', readers, async (req, res) => {
    res.json(toUser(await users.get(currentUser(res), req.params.id)));
  });

  router.get('/:id/syllabi', readers, async (req, res) => {
    const { _id: authorId } = await users.get(currentUser(res), req.params.id);
    const query = parseListQuery(syllabusList, req.query);
    res.json(toPage(query, await syllabi.pageOf(authorId, query), toSyllabus));
  });

  router.patch('/:id', guard.requireRole('administrator'), async (req, res) => {
    const { _id } = await users.get(currentUser(res), req.params.id);
    res.json(toUser(await users.change(_id, parseChanges(userBody, req.body))));
  });

  return router;
}
