import type { z } from 'zod';
import type { FoundPage } from '../../shared/database.types.ts';
import type { JoinedSyllabus } from '../../shared/syllabi.types.ts';
import type { syllabusList } from './syllabus-list.ts';

export type SyllabusListQuery = z.infer<typeof syllabusList>;

export interface SyllabiStore {
  /** The syllabi of one author. */
  pageOf(authorId: string, query: SyllabusListQuery): Promise<FoundPage<JoinedSyllabus>>;
}
