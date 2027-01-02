import type { FoundPage } from '../../shared/database.types.ts';
import type { JoinedSyllabus } from '../../shared/syllabi.types.ts';
import type { SyllabiStore, SyllabusListQuery } from './syllabi.types.ts';

export class SyllabusService {
  readonly #syllabi: SyllabiStore;

  constructor(syllabi: SyllabiStore) {
    this.#syllabi = syllabi;
  }

  pageOf(authorId: string, query: SyllabusListQuery): Promise<FoundPage<JoinedSyllabus>> {
    return this.#syllabi.pageOf(authorId, query);
  }
}
