import { randomUUID } from 'node:crypto';
import { saveUnique } from '../db/errors.ts';
import type { SubjectRecord } from '../db/records.ts';
import { conflict, notFound } from '../http/errors.ts';
import type { ListQuery } from '../http/list-query.ts';
import type { SubjectValues } from './subject.ts';
import type { SubjectsRepository } from './subjects.repository.ts';

export type SubjectService = ReturnType<typeof subjectService>;

export function subjectService(subjects: SubjectsRepository) {
  return {
    page: (query: ListQuery) => subjects.page(query),

    get: async (id: string): Promise<SubjectRecord> => existing(await subjects.find(id)),

    async create(values: SubjectValues): Promise<SubjectRecord> {
      const now = new Date();
      const subject = { _id: randomUUID(), ...values, createdAt: now, updatedAt: now };
      await saveUnique(() => subjects.insert(subject), courseCodeInUse);
      return subject;
    },

    async replace(id: string, values: SubjectValues): Promise<SubjectRecord> {
      const changes = { ...values, updatedAt: new Date() };
      return existing(await saveUnique(() => subjects.update(id, changes), courseCodeInUse));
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

function courseCodeInUse() {
  const message = 'This course code is already in use.';
  return conflict(message, { courseCode: message });
}

function existing(subject: SubjectRecord | null): SubjectRecord {
  if (!subject) {
    throw notFound('Subject');
  }
  return subject;
}
