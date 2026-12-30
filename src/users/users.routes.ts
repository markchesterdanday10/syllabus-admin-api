import { Router } from 'express';
import { currentUser, requireRole } from '../auth/session-guard.ts';
import { listQuery, parseListQuery, toPage } from '../http/list-query.ts';
import { oneOf } from '../http/request-values.ts';
import { DEPARTMENTS, ROLES } from '../models.ts';
import { toUser } from './user.ts';
import type { UserService } from './users.service.ts';

const userList = listQuery({
  sorts: ['name', 'employeeId', 'department', 'role', 'createdAt'],
  direction: 'asc',
  filters: { department: oneOf(DEPARTMENTS), role: oneOf(ROLES) },
});

export function userRoutes(users: UserService): Router {
  const router = Router();
  const readers = requireRole('administrator', 'area-chair');

  router.get('/', readers, async (req, res) => {
    const query = parseListQuery(userList, req.query);
    res.json(toPage(query, await users.page(currentUser(res), query), toUser));
  });

  router.get('/:id', readers, async (req, res) => {
    res.json(toUser(await users.get(currentUser(res), req.params.id)));
  });

  return router;
}
