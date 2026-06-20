import { describe, expect, it, vi } from 'vitest';
import {
  TEACHERS_COLLECTION,
  fetchTeacherMinReasonLength,
  normalizeMinReasonLength,
  teacherClassConditions,
} from '../../src/data/teacher-settings-repository.js';

function fakeDeps(docData, empty = false) {
  return {
    db: { name: 'db' },
    collection: vi.fn((...args) => ({ kind: 'collection', args })),
    query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
    where: vi.fn((field, op, value) => ({ field, op, value })),
    getDocs: vi.fn(async () => ({
      empty,
      docs: empty ? [] : [{ data: () => docData }],
    })),
  };
}

describe('teacher settings repository', () => {
  it('builds teacher class conditions with string grade and class', () => {
    expect(teacherClassConditions({ school: 'Alpha', grade: 3, class: 2 })).toEqual([
      ['school', '==', 'Alpha'],
      ['grade', '==', '3'],
      ['class', '==', '2'],
    ]);
  });

  it('normalizes positive min reason lengths', () => {
    expect(normalizeMinReasonLength(45)).toBe(45);
    expect(normalizeMinReasonLength(0)).toBe(30);
    expect(normalizeMinReasonLength('45')).toBe(30);
  });

  it('fetches the teacher min reason length', async () => {
    const deps = fakeDeps({ minReasonLength: 42 });

    await expect(fetchTeacherMinReasonLength({ school: 'Alpha', grade: 3, class: 2 }, deps))
      .resolves.toBe(42);
    expect(deps.collection).toHaveBeenCalledWith(deps.db, TEACHERS_COLLECTION);
    expect(deps.where.mock.calls).toEqual([
      ['school', '==', 'Alpha'],
      ['grade', '==', '3'],
      ['class', '==', '2'],
    ]);
  });

  it('returns null when no teacher document matches', async () => {
    const deps = fakeDeps(null, true);

    await expect(fetchTeacherMinReasonLength({ school: 'Alpha', grade: 3, class: 2 }, deps))
      .resolves.toBeNull();
  });
});
