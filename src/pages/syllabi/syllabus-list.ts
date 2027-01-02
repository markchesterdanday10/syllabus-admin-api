import { z } from 'zod';
import { SYLLABUS_STATUSES } from '../../models.ts';
import { listQuery } from '../../shared/list-query.utils.ts';
import { oneOf } from '../../shared/request-values.utils.ts';

/** The query of every list of syllabi. */
export const syllabusList = listQuery({
  sorts: ['updatedAt', 'createdAt', 'title', 'status', 'author'],
  direction: 'desc',
  filters: { status: oneOf(SYLLABUS_STATUSES), subjectId: z.string(), schoolYearId: z.string() },
});
