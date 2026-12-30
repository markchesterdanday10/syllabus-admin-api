import type { SyllabiRepository } from './syllabi.repository.ts';
import type { SyllabusListQuery } from './syllabus-list.ts';

export type SyllabusService = ReturnType<typeof syllabusService>;

export function syllabusService(syllabi: SyllabiRepository) {
  return {
    pageOf: (authorId: string, query: SyllabusListQuery) => syllabi.pageOf(authorId, query),
  };
}
