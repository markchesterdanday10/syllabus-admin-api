import { z } from 'zod';
import { listQuery } from '../http/list-query.ts';
import { oneOf } from '../http/request-values.ts';
import { SYLLABUS_STATUSES } from '../models.ts';

/** The query of every list of syllabi. */
export const syllabusList = listQuery({
  sorts: ['updatedAt', 'createdAt', 'title', 'status', 'author'],
  direction: 'desc',
  filters: { status: oneOf(SYLLABUS_STATUSES), subjectId: z.string(), schoolYearId: z.string() },
});

export type SyllabusListQuery = z.infer<typeof syllabusList>;
