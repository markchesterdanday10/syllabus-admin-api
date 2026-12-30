/** Fixed values that the contract defines. `contract.spec.ts` checks that they match it. */

export const ROLES = ['administrator', 'area-chair', 'faculty'] as const;
export type Role = (typeof ROLES)[number];

export const DEPARTMENTS = ['wmad', 'business-analytics', 'service-management'] as const;
export type Department = (typeof DEPARTMENTS)[number];

export const SCHOOL_YEAR_STATUSES = ['open', 'closed'] as const;
export type SchoolYearStatus = (typeof SCHOOL_YEAR_STATUSES)[number];

export const SYLLABUS_STATUSES = ['needs-review', 'needs-revisions', 'approved'] as const;
export type SyllabusStatus = (typeof SYLLABUS_STATUSES)[number];

export const NOTIFICATION_TYPES = ['syllabus-status-changed'] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const SYLLABUS_STATUS_LABELS: Record<SyllabusStatus, string> = {
  'needs-review': 'Needs review',
  'needs-revisions': 'Needs revisions',
  approved: 'Approved',
};
