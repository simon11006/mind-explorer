import { describe, expect, it } from 'vitest';
import {
  hasCompleteStudentHomeIdentity,
  normalizeStudentHomeIdentity,
} from '../../src/ui/student-home/student-home-identity.js';

describe('student home identity', () => {
  it('normalizes legacy student identity field names', () => {
    const identity = normalizeStudentHomeIdentity({
      school: '처인초',
      studentGrade: '4',
      studentClass: '1',
      studentNumber: '7',
    });

    expect(identity).toEqual({ school: '처인초', grade: '4', class: '1', number: '7' });
    expect(hasCompleteStudentHomeIdentity(identity)).toBe(true);
  });

  it('uses legacy values when canonical fields are temporarily empty', () => {
    expect(normalizeStudentHomeIdentity({
      school: '처인초',
      grade: '',
      class: null,
      number: undefined,
      studentGrade: '4',
      studentClass: '1',
      studentNumber: '7',
    })).toEqual({ school: '처인초', grade: '4', class: '1', number: '7' });
  });

  it('rejects an identity before a required field is available', () => {
    expect(hasCompleteStudentHomeIdentity({
      school: '처인초', grade: '4', class: '1', number: undefined,
    })).toBe(false);
  });
});
