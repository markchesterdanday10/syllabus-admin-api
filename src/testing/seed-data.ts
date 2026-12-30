import type { SyllabusStatus } from '../shared/models.types.ts';
import type { SchoolYearRecord } from '../shared/records.types.ts';
import type { CommentRow, SubjectRow, SyllabusRow, UserRow } from './testing.types.ts';

/**
 * The same made-up records as the frontend's mock API (`src/mocks/seed.ts` there), so its browser
 * tests also work with this server. Change both together.
 */

/** Every seeded account uses this password. */
export const SEED_PASSWORD = 'password123';

export const SEED_IDS = {
  admin: 'user-01',
  chair: 'user-02',
  faculty: 'user-03',
} as const;

export const USERS: UserRow[] = [
  ['Alex Rivera', 'admin', 'wmad', 'administrator'],
  ['Morgan Lee', 'chair', 'wmad', 'area-chair'],
  ['Sam Torres', 'faculty', 'wmad', 'faculty'],
  ['Priya Nair', 'priya.nair', 'business-analytics', 'administrator'],
  ['Jordan Blake', 'jordan.blake', 'business-analytics', 'area-chair'],
  ['Casey Kim', 'casey.kim', 'service-management', 'area-chair'],
  ['Taylor Quinn', 'taylor.quinn', 'wmad', 'faculty'],
  ['Robin Castillo', 'robin.castillo', 'wmad', 'faculty'],
  ['Jamie Okafor', 'jamie.okafor', 'business-analytics', 'faculty'],
  ['Avery Santos', 'avery.santos', 'business-analytics', 'faculty'],
  ['Riley Chen', 'riley.chen', 'business-analytics', 'faculty'],
  ['Drew Mendoza', 'drew.mendoza', 'service-management', 'faculty'],
  ['Harper Singh', 'harper.singh', 'service-management', 'faculty'],
  ['Quinn Delgado', 'quinn.delgado', 'service-management', 'faculty'],
  ['Skyler Evans', 'skyler.evans', 'service-management', 'faculty'],
];

/** The last two are not used by any syllabus, so they can be deleted. */
export const SUBJECTS: SubjectRow[] = [
  ['WMAD-101', 'Web Fundamentals', 3, 'HTML, CSS and JavaScript basics.'],
  ['WMAD-201', 'Mobile App Development', 4, 'Building and testing small mobile apps.'],
  ['WMAD-202', 'Server-Side Programming', 3, 'HTTP services, databases and sessions.'],
  ['WMAD-301', 'Interface Design Studio', 2.5, 'Accessible interface design and critique.'],
  ['BA-101', 'Introduction to Analytics', 3, 'Asking and answering questions with data.'],
  ['BA-201', 'Data Visualization', 3, 'Choosing, building and explaining charts.'],
  ['BA-202', 'Applied Statistics', 4, 'Sampling, estimation and testing.'],
  ['SM-101', 'Service Operations', 3, 'How service teams plan and run their work.'],
  ['SM-201', 'IT Service Management', 3, 'Incidents, changes and service levels.'],
  ['SM-202', 'Customer Experience', 1.5, 'Mapping and improving customer journeys.'],
  ['BA-301', 'Forecasting Methods', 3, 'Time series and simple forecasting models.'],
  ['SM-301', 'Service Design Capstone', 6, 'A term-long service design project.'],
];

/** The last one is not used by any syllabus, so it can be deleted. */
export const SCHOOL_YEARS: Pick<SchoolYearRecord, 'startDate' | 'endDate' | 'status'>[] = [
  { startDate: '2024-08-05', endDate: '2025-05-30', status: 'closed' },
  { startDate: '2025-08-04', endDate: '2026-05-29', status: 'closed' },
  { startDate: '2026-08-03', endDate: '2027-05-28', status: 'open' },
  { startDate: '2027-08-02', endDate: '2028-05-26', status: 'open' },
];

export const REVIEW: SyllabusStatus = 'needs-review';

export const REVISE: SyllabusStatus = 'needs-revisions';

export const DONE: SyllabusStatus = 'approved';

/** Oldest first. Sam Torres (3) has 11, enough for a second page. */
export const SYLLABI: SyllabusRow[] = [
  [3, 1, 1, 'Day section', DONE, 2, ['web-fundamentals-day.pdf', 184320]],
  [7, 2, 1, 'Day section', DONE, 0],
  [9, 5, 1, 'Morning section', DONE, 1],
  [12, 8, 1, 'Day section', DONE, 0, ['service-operations.pdf', 96256]],
  [3, 3, 1, 'Evening section', DONE, 0],
  [10, 6, 1, 'Studio section', DONE, 0],
  [13, 9, 1, 'Day section', REVISE, 1],
  [3, 1, 2, 'Day section', DONE, 1],
  [8, 4, 2, 'Studio section', DONE, 0],
  [11, 7, 2, 'Day section', DONE, 2],
  [3, 2, 2, 'Evening section', REVISE, 0],
  [14, 10, 2, 'Weekend section', DONE, 0],
  [9, 5, 2, 'Morning section', DONE, 0],
  [3, 3, 2, 'Day section', DONE, 1],
  [2, 1, 2, 'Honours section', DONE, 0],
  [15, 8, 2, 'Evening section', REVIEW, 0],
  [3, 1, 3, 'Day section', DONE, 1, ['web-fundamentals-2026.pdf', 201728]],
  [7, 2, 3, 'Day section', REVISE, 1],
  [10, 6, 3, 'Studio section', REVIEW, 0],
  [3, 1, 3, 'Evening section', REVIEW, 0],
  [12, 8, 3, 'Day section', DONE, 0],
  [3, 2, 3, 'Day section', REVISE, 2],
  [11, 7, 3, 'Day section', REVIEW, 1],
  [3, 2, 3, 'Evening section', REVIEW, 0],
  [13, 9, 3, 'Day section', REVISE, 0],
  [5, 5, 3, 'Honours section', DONE, 0],
  [3, 3, 3, 'Day section', DONE, 0],
  [8, 4, 3, 'Studio section', REVISE, 1],
  [3, 4, 3, 'Evening section', REVIEW, 0],
  [14, 10, 3, 'Weekend section', REVIEW, 0],
];

export const COMMENTS: CommentRow[] = [
  [1, 2, 'The weekly outline is clear. Approved.'],
  [7, 6, 'Please add the grading breakdown.'],
  [11, 2, 'The project deadline falls on a holiday. Please move it.'],
  [11, 3, 'Thanks, I will move it to the following week.'],
  [18, 2, 'Please list the devices students need.'],
  [22, 2, 'Weeks 6 and 7 cover the same topic.'],
  [22, 3, 'Week 7 should be testing. I will correct it.'],
  [22, 1, 'Please also update the reading list.'],
  [25, 6, 'The learning outcomes need to be measurable.'],
  [28, 2, 'Add an accessibility topic before the midterm.'],
];
