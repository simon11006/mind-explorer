import { describe, expect, it, vi } from 'vitest';
import {
  STUDENTS_COLLECTION,
  fetchStudentByClassIdentity,
  fetchStudentByNameNumber,
  studentClassIdentityConditions,
  studentNameNumberConditions,
} from '../../src/data/students-repository.js';

function fakeDeps(docData = null) {
  return {
    db: { name: 'db' },
    collection: vi.fn((...args) => ({ kind: 'collection', args })),
    query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
    where: vi.fn((field, op, value) => ({ field, op, value })),
    getDocs: vi.fn(async () => ({
      empty: !docData,
      docs: docData ? [{ id: 'student-doc', data: () => docData }] : [],
    })),
  };
}

describe('students repository', () => {
  it('builds class identity conditions', () => {
    expect(studentClassIdentityConditions({
      school: 'Alpha',
      grade: 3,
      class: 2,
      number: 5,
    })).toEqual([
      ['school', '==', 'Alpha'],
      ['grade', '==', 3],
      ['class', '==', 2],
      ['number', '==', 5],
    ]);
  });

  it('builds name and number conditions', () => {
    expect(studentNameNumberConditions({ name: 'Min', number: 5 })).toEqual([
      ['name', '==', 'Min'],
      ['number', '==', 5],
    ]);
  });

  it('fetches a student by class identity', async () => {
    const deps = fakeDeps({ name: 'Min' });

    await expect(fetchStudentByClassIdentity({
      school: 'Alpha',
      grade: 3,
      class: 2,
      number: 5,
    }, deps)).resolves.toEqual({ id: 'student-doc', name: 'Min' });
    expect(deps.collection).toHaveBeenCalledWith(deps.db, STUDENTS_COLLECTION);
    expect(deps.where.mock.calls).toEqual([
      ['school', '==', 'Alpha'],
      ['grade', '==', 3],
      ['class', '==', 2],
      ['number', '==', 5],
    ]);
  });

  it('fetches a student by name and number', async () => {
    const deps = fakeDeps({ school: 'Alpha' });

    await expect(fetchStudentByNameNumber({ name: 'Min', number: 5 }, deps))
      .resolves.toEqual({ id: 'student-doc', school: 'Alpha' });
    expect(deps.where.mock.calls).toEqual([
      ['name', '==', 'Min'],
      ['number', '==', 5],
    ]);
  });

  it('returns null when no student matches', async () => {
    await expect(fetchStudentByClassIdentity({
      school: 'Alpha',
      grade: 3,
      class: 2,
      number: 5,
    }, fakeDeps(null))).resolves.toBeNull();
  });
});
