import type { syllabusService } from '../pages/syllabi/syllabi.service.ts';
import type { Department, SyllabusStatus } from './models.types.ts';
import type {
  SchoolYearRecord,
  SubjectRecord,
  SyllabusFile,
  SyllabusRecord,
  UserRecord,
} from './records.types.ts';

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

export type SyllabusService = ReturnType<typeof syllabusService>;
