import type { SyllabiRepository, SyllabusListQuery } from './syllabi.types.ts';

export function syllabusService(syllabi: SyllabiRepository) {
  return {
    pageOf: (authorId: string, query: SyllabusListQuery) => syllabi.pageOf(authorId, query),
  };
}
