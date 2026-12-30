import type { JoinedSyllabus, Syllabus } from '../shared/syllabi.types.ts';

export function toSyllabus(record: JoinedSyllabus): Syllabus {
  const { _id, title, description, status, author, subject, schoolYear, file, version } = record;
  return {
    id: _id,
    title,
    description,
    status,
    author: { id: author._id, name: author.name, department: author.department },
    subject: { id: subject._id, courseCode: subject.courseCode, title: subject.title },
    schoolYear: { id: schoolYear._id, title: schoolYear.title },
    file: file && { name: file.name, mimeType: file.mimeType, sizeBytes: file.sizeBytes },
    version,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}
