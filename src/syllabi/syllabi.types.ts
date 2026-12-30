import type { z } from 'zod';
import type { syllabiRepository } from './syllabi.repository.ts';
import type { syllabusList } from './syllabus-list.ts';

export type SyllabusListQuery = z.infer<typeof syllabusList>;

export type SyllabiRepository = ReturnType<typeof syllabiRepository>;
