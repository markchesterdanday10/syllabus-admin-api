import { randomUUID } from 'node:crypto';
import type { FoundPage } from '../../shared/database.types.ts';
import { saveUnique } from '../../shared/database.utils.ts';
import { conflict, notFound } from '../../shared/errors.utils.ts';
import type { ListQuery } from '../../shared/list-query.types.ts';
import type { SubjectRecord } from '../../shared/records.types.ts';
import type { SubjectsStore, SubjectValues } from './subjects.types.ts';
import { courseCodeInUse, existingSubject } from './subjects.utils.ts';

export class SubjectService {
  readonly #subjects: SubjectsStore;

  constructor(subjects: SubjectsStore) {
    this.#subjects = subjects;
  }

  page(query: ListQuery): Promise<FoundPage<SubjectRecord>> {
    return this.#subjects.page(query);
  }

  async get(id: string): Promise<SubjectRecord> {
    return existingSubject(await this.#subjects.find(id));
  }

  async create(values: SubjectValues): Promise<SubjectRecord> {
    const now = new Date();
    const subject = { _id: randomUUID(), ...values, createdAt: now, updatedAt: now };
    await saveUnique(() => this.#subjects.insert(subject), courseCodeInUse);
    return subject;
  }

  async replace(id: string, values: SubjectValues): Promise<SubjectRecord> {
    const changes = { ...values, updatedAt: new Date() };
    const save = () => this.#subjects.update(id, changes);
    return existingSubject(await saveUnique(save, courseCodeInUse));
  }

  async remove(id: string): Promise<void> {
    const result = await this.#subjects.remove(id);
    if (result === 'missing') {
      throw notFound('Subject');
    }
    if (result === 'in-use') {
      throw conflict('This subject is still used by a syllabus.');
    }
  }
}
