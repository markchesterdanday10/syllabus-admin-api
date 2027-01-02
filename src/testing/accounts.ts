import type { UserRecord } from '../shared/records.types.ts';

/** Every test account uses this password. */
export const PASSWORD = 'password123';

/** One account for each role. `useApi()` adds them before each test. */
export const ACCOUNTS = {
  admin: {
    _id: 'admin',
    employeeId: 'EMP-0001',
    name: 'Alex Rivera',
    email: 'admin@example.com',
    department: 'wmad',
    role: 'administrator',
  },
  chair: {
    _id: 'chair',
    employeeId: 'EMP-0002',
    name: 'Morgan Lee',
    email: 'chair@example.com',
    department: 'wmad',
    role: 'area-chair',
  },
  faculty: {
    _id: 'faculty',
    employeeId: 'EMP-0003',
    name: 'Sam Torres',
    email: 'faculty@example.com',
    department: 'wmad',
    role: 'faculty',
  },
} satisfies Record<string, Partial<UserRecord>>;
