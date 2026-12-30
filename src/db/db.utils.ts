import type { Collections } from '../shared/database.types.ts';

/** Does nothing for indexes that exist. The unique ones are what prevents duplicates. */
export async function createIndexes(collections: Collections): Promise<void> {
  // The database deletes these records itself, at most a minute or so after they expire.
  const expire = { key: { expiresAt: 1 }, expireAfterSeconds: 0 } as const;
  await Promise.all([
    collections.users.createIndexes([
      { key: { email: 1 }, unique: true },
      { key: { employeeId: 1 }, unique: true },
    ]),
    collections.subjects.createIndexes([
      // Strength 2 ignores case, so "web 101" and "WEB 101" are the same course.
      { key: { courseCode: 1 }, unique: true, collation: { locale: 'en', strength: 2 } },
    ]),
    collections.schoolYears.createIndexes([{ key: { title: 1 }, unique: true }]),
    collections.syllabi.createIndexes([
      { key: { authorId: 1 } },
      { key: { subjectId: 1 } },
      { key: { schoolYearId: 1 } },
      { key: { updatedAt: -1 } },
    ]),
    collections.syllabusVersions.createIndexes([
      { key: { syllabusId: 1, version: -1 }, unique: true },
    ]),
    collections.comments.createIndexes([{ key: { syllabusId: 1, createdAt: -1 } }]),
    collections.notifications.createIndexes([
      { key: { userId: 1, createdAt: -1 } },
      { key: { syllabusId: 1 } },
    ]),
    collections.sessions.createIndexes([{ key: { userId: 1 } }, expire]),
    collections.passwordResets.createIndexes([{ key: { userId: 1 } }, expire]),
    collections.attempts.createIndexes([expire]),
  ]);
}
