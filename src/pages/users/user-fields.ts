import { DEPARTMENTS } from '../../models.ts';
import { oneOf, text } from '../../shared/request-values.utils.ts';

/** What people may fill in about themselves, in signup and on the account page. */
export const profileFields = {
  employeeId: text(40),
  name: text(120),
  department: oneOf(DEPARTMENTS),
};
