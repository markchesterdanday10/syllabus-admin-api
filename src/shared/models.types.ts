import type {
  DEPARTMENTS,
  NOTIFICATION_TYPES,
  ROLES,
  SCHOOL_YEAR_STATUSES,
  SYLLABUS_STATUSES,
} from '../models.ts';

export type Role = (typeof ROLES)[number];

export type Department = (typeof DEPARTMENTS)[number];

export type SchoolYearStatus = (typeof SCHOOL_YEAR_STATUSES)[number];

export type SyllabusStatus = (typeof SYLLABUS_STATUSES)[number];

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
