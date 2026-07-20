import { describe, expect, it, vi } from 'vitest';
import {
  fetchStudentDailyActivities,
  recordStudentDailyActivity,
  studentDailyActivityId,
} from '../../src/data/student-daily-activity-repository.js';

const student = { id: 'student-1', school: '한국초', grade: '4', class: '1', number: '2' };

describe('student daily activity repository', () => {
  it('uses one deterministic document id per student, activity, and date', async () => {
    const deps = {
      db: {},
      doc: vi.fn(() => ({ path: 'daily-ref' })),
      setDoc: vi.fn().mockResolvedValue(undefined),
    };

    const first = await recordStudentDailyActivity(student, 'worryVisit', '2026-07-17', 3, deps);
    const second = await recordStudentDailyActivity(student, 'worryVisit', '2026-07-17', 3, deps);

    expect(first.id).toBe(second.id);
    expect(first.id).toBe(studentDailyActivityId(student, 'worryVisit', '2026-07-17'));
    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'studentDailyActivities', first.id);
    expect(deps.setDoc).toHaveBeenLastCalledWith(
      { path: 'daily-ref' },
      expect.objectContaining({ studentId: 'student-1', activity: 'worryVisit', date: '2026-07-17', points: 3 }),
      { merge: true },
    );
  });

  it('fetches accumulated activities by stable student id', async () => {
    const deps = {
      db: {},
      collection: vi.fn(() => ({ path: 'daily' })),
      where: vi.fn(() => ({ field: 'studentId' })),
      query: vi.fn(() => ({ query: true })),
      getDocs: vi.fn().mockResolvedValue({
        docs: [{ id: 'visit-1', data: () => ({ activity: 'worryVisit', points: 3 }) }],
      }),
    };

    const rows = await fetchStudentDailyActivities(student, deps);
    expect(rows).toEqual([{ id: 'visit-1', activity: 'worryVisit', points: 3 }]);
    expect(deps.where).toHaveBeenCalledWith('studentId', '==', 'student-1');
  });
});
