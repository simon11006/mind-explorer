import { describe, expect, it, vi } from 'vitest';
import {
  TEACHERS_COLLECTION,
  batchUpdateTeachersByConditions,
  createTeacher,
  fetchTeacherMinReasonLength,
  normalizeMinReasonLength,
  queryTeachers,
  teacherClassConditions,
  updateTeacherByUserId,
  updateTeacherById,
} from '../../src/data/teacher-settings-repository.js';

function fakeDeps(docData, empty = false) {
  const fakeRef = { kind: 'doc-ref' };
  return {
    db: { name: 'db' },
    doc: vi.fn((...args) => ({ kind: 'doc', args })),
    collection: vi.fn((...args) => ({ kind: 'collection', args })),
    query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
    where: vi.fn((field, op, value) => ({ field, op, value })),
    getDocs: vi.fn(async () => ({
      empty,
      docs: empty ? [] : [{ id: 'teacher-doc', ref: fakeRef, data: () => docData }],
    })),
    updateDoc: vi.fn(async () => undefined),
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

  it('normalizes min reason lengths', () => {
    expect(normalizeMinReasonLength(45)).toBe(45);
    // 교사 설정 화면이 "0 = 제한 없음"이라 안내하므로 0은 그대로 살린다.
    expect(normalizeMinReasonLength(0)).toBe(0);
    expect(normalizeMinReasonLength(-1)).toBe(30);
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

  it('0(제한 없음)을 30으로 되돌리지 않는다', async () => {
    const deps = fakeDeps({ minReasonLength: 0 });

    await expect(fetchTeacherMinReasonLength({ school: 'Alpha', grade: 3, class: 2 }, deps))
      .resolves.toBe(0);
  });

  it('음수나 비정수 설정값은 기본 30자로 되돌린다', async () => {
    await expect(fetchTeacherMinReasonLength(
      { school: 'Alpha', grade: 3, class: 2 }, fakeDeps({ minReasonLength: -10 }),
    )).resolves.toBe(30);
    await expect(fetchTeacherMinReasonLength(
      { school: 'Alpha', grade: 3, class: 2 }, fakeDeps({ minReasonLength: '20' }),
    )).resolves.toBe(30);
  });

  it('returns null when no teacher document matches', async () => {
    const deps = fakeDeps(null, true);

    await expect(fetchTeacherMinReasonLength({ school: 'Alpha', grade: 3, class: 2 }, deps))
      .resolves.toBeNull();
  });

  it('updates teacher by userId and returns merged result', async () => {
    const deps = fakeDeps({ name: 'Kim' });

    const result = await updateTeacherByUserId('teacher1', { name: 'Lee' }, deps);

    expect(deps.where).toHaveBeenCalledWith('id', '==', 'teacher1');
    expect(deps.updateDoc).toHaveBeenCalledWith(
      { kind: 'doc-ref' },
      expect.objectContaining({ name: 'Lee', updatedAt: expect.any(Date) })
    );
    expect(result).toMatchObject({ id: 'teacher-doc', name: 'Lee' });
  });

  it('returns null when no teacher matches updateTeacherByUserId', async () => {
    const deps = fakeDeps(null, true);
    await expect(updateTeacherByUserId('nobody', { name: 'X' }, deps)).resolves.toBeNull();
    expect(deps.updateDoc).not.toHaveBeenCalled();
  });

  it('updates teacher by doc id via updateTeacherById', async () => {
    const deps = fakeDeps({});

    const result = await updateTeacherById('doc-abc', { school: 'Beta' }, deps);

    expect(deps.doc).toHaveBeenCalledWith(deps.db, TEACHERS_COLLECTION, 'doc-abc');
    expect(deps.updateDoc).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'doc' }),
      expect.objectContaining({ school: 'Beta', updatedAt: expect.any(Date) })
    );
    expect(result).toMatchObject({ id: 'doc-abc', school: 'Beta' });
  });

  it('creates a teacher document', async () => {
    const fakeDocRef = { id: 'new-teacher' };
    const deps = { ...fakeDeps({}), addDoc: vi.fn(async () => fakeDocRef) };
    const payload = { name: 'Park', id: 'park01', school: 'Alpha' };

    const result = await createTeacher(payload, deps);

    expect(deps.collection).toHaveBeenCalledWith(deps.db, TEACHERS_COLLECTION);
    expect(deps.addDoc).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'collection' }),
      payload
    );
    expect(result).toBe(fakeDocRef);
  });

  it('queries teachers by conditions', async () => {
    const deps = fakeDeps({ school: 'Alpha' });

    const result = await queryTeachers([['school', '==', 'Alpha']], deps);

    expect(deps.collection).toHaveBeenCalledWith(deps.db, TEACHERS_COLLECTION);
    expect(deps.where).toHaveBeenCalledWith('school', '==', 'Alpha');
    expect(result).toEqual([{ id: 'teacher-doc', school: 'Alpha' }]);
  });

  it('returns an empty array when no teachers match', async () => {
    const deps = fakeDeps(null, true);
    await expect(queryTeachers([], deps)).resolves.toEqual([]);
  });

  it('batch updates only docs where updateFn returns a truthy payload', async () => {
    const refA = { kind: 'doc-ref', id: 'a' };
    const refB = { kind: 'doc-ref', id: 'b' };
    const deps = {
      db: { name: 'db' },
      collection: vi.fn((...args) => ({ kind: 'collection', args })),
      query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
      where: vi.fn((field, op, value) => ({ field, op, value })),
      getDocs: vi.fn(async () => ({
        docs: [
          { id: 'teacher-a', ref: refA, data: () => ({ school: 5 }) },
          { id: 'teacher-b', ref: refB, data: () => ({ school: 'Alpha' }) },
        ],
      })),
      updateDoc: vi.fn(async () => undefined),
    };

    const updateFn = (data) => (typeof data.school !== 'string' ? { school: String(data.school) } : null);

    const result = await batchUpdateTeachersByConditions([['school', '==', 5]], updateFn, deps);

    expect(deps.collection).toHaveBeenCalledWith(deps.db, TEACHERS_COLLECTION);
    expect(deps.updateDoc).toHaveBeenCalledTimes(1);
    expect(deps.updateDoc).toHaveBeenCalledWith(refA, { school: '5' });
    expect(result).toEqual({ updatedCount: 1 });
  });
});
