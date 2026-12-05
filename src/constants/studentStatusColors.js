import { STUDENT_STATUSES } from './statuses';

export const STUDENT_STATUS_COLORS = Object.freeze({
  [STUDENT_STATUSES.STUDYING]: 'success',
  [STUDENT_STATUSES.PASSED_OUT]: 'info',
  [STUDENT_STATUSES.LEFT]: 'warning',
  [STUDENT_STATUSES.TC_ISSUED]: 'secondary',
});
