import { randomUUID } from 'node:crypto';
import { saveUnique } from '../../shared/database.utils.ts';
import { conflict, notFound } from '../../shared/errors.utils.ts';
import type { ListQuery } from '../../shared/list-query.types.ts';
import type { SubjectRecord } from '../../shared/records.types.ts';
import type { SubjectsRepository, SubjectValues } from './subjects.types.ts';
import { courseCodeInUse, existingSubject } from './subjects.utils.ts';

export function subjectService(subjects: SubjectsRepository) {
  return {
    page: (query: ListQuery) => subjects.page(query),

    get: async (id: string): Promise<SubjectRecord> => existingSubject(await subjects.find(id)),

    async create(values: SubjectValues): Promise<SubjectRecord> {
      const now = new Date();
      const subject = { _id: randomUUID(), ...values, createdAt: now, updatedAt: now };
      await saveUnique(() => subjects.insert(subject), courseCodeInUse);
      return subject;
    },

    async replace(id: string, values: SubjectValues): Promise<SubjectRecord> {
      const changes = { ...values, updatedAt: new Date() };
      return existingSubject(await saveUnique(() => subjects.update(id, changes), courseCodeInUse));
    },

    async remove(id: string): Promise<void> {
      const result = await subjects.remove(id);
      if (result === 'missing') {
        throw notFound('Subject');
      }
      if (result === 'in-use') {
        throw conflict('This subject is still used by a syllabus.');
      }
    },
  };
}
