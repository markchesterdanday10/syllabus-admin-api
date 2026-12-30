import type {
  SchoolYearRecord,
  SubjectRecord,
  SyllabusFile,
  SyllabusRecord,
  UserRecord,
} from '../db/records.ts';
import type { Department, SyllabusStatus } from '../models.ts';

/** A stored syllabus together with what it refers to. */
export interface JoinedSyllabus extends SyllabusRecord {
  author: Pick<UserRecord, '_id' | 'name' | 'department'>;
  subject: Pick<SubjectRecord, '_id' | 'courseCode' | 'title'>;
  schoolYear: Pick<SchoolYearRecord, '_id' | 'title'>;
}

export interface Syllabus {
  id: string;
  title: string;
  description: string;
  status: SyllabusStatus;
  author: { id: string; name: string; department: Department };
  subject: { id: string; courseCode: string; title: string };
  schoolYear: { id: string; title: string };
  file: SyllabusFile | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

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
