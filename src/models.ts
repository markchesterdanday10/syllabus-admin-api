import type { SyllabusStatus } from './shared/models.types.ts';

/** Fixed values that the contract defines. `contract.spec.ts` checks that they match it. */

export const ROLES = ['administrator', 'area-chair', 'faculty'] as const;

export const DEPARTMENTS = ['wmad', 'business-analytics', 'service-management'] as const;

export const SCHOOL_YEAR_STATUSES = ['open', 'closed'] as const;

export const SYLLABUS_STATUSES = ['needs-review', 'needs-revisions', 'approved'] as const;

export const NOTIFICATION_TYPES = ['syllabus-status-changed'] as const;

export const SYLLABUS_STATUS_LABELS: Record<SyllabusStatus, string> = {
  'needs-review': 'Needs review',
  'needs-revisions': 'Needs revisions',
  approved: 'Approved',
};
