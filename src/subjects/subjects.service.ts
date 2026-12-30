import { randomUUID } from 'node:crypto';
import { isDuplicate } from '../db/errors.ts';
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
      await saveUniqueCourseCode(() => subjects.insert(subject));
      return subject;
    },

    async replace(id: string, values: SubjectValues): Promise<SubjectRecord> {
      const changes = { ...values, updatedAt: new Date() };
      return existing(await saveUniqueCourseCode(() => subjects.update(id, changes)));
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

/** The unique index decides, so two requests cannot take the same code at the same moment. */
async function saveUniqueCourseCode<T>(save: () => Promise<T>): Promise<T> {
  try {
    return await save();
  } catch (error) {
    if (isDuplicate(error)) {
      const message = 'This course code is already in use.';
      throw conflict(message, { courseCode: message });
    }
    throw error;
  }
}

function existing(subject: SubjectRecord | null): SubjectRecord {
  if (!subject) {
    throw notFound('Subject');
  }
  return subject;
}
