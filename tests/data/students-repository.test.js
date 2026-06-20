import { describe, expect, it, vi } from 'vitest';
import {
  STUDENTS_COLLECTION,
  batchUpdateStudentsByConditions,
  createStudent,
  fetchStudentByClassIdentity,
  fetchStudentByNameNumber,
  fetchStudentById,
  queryStudents,
  studentClassIdentityConditions,
  studentNameNumberConditions,
  updateStudentById,
} from '../../src/data/students-repository.js';

function fakeDeps(docData = null) {
  return {
    db: { name: 'db' },
    doc: vi.fn((...args) => ({ kind: 'doc', args })),
    collection: vi.fn((...args) => ({ kind: 'collection', args })),
    query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
    where: vi.fn((field, op, value) => ({ field, op, value })),
    getDocs: vi.fn(async () => ({
      empty: !docData,
      docs: docData ? [{ id: 'student-doc', data: () => docData }] : [],
    })),
    getDoc: vi.fn(async () => ({
      id: 'student-doc',
      exists: () => !!docData,
      data: () => docData,
    })),
    updateDoc: vi.fn(async () => undefined),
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

  it('fetches a student by doc id', async () => {
    const deps = fakeDeps({ name: 'Min' });

    await expect(fetchStudentById('student-doc', deps))
      .resolves.toEqual({ id: 'student-doc', name: 'Min' });
    expect(deps.doc).toHaveBeenCalledWith(deps.db, STUDENTS_COLLECTION, 'student-doc');
  });

  it('returns null from fetchStudentById when the doc does not exist', async () => {
    await expect(fetchStudentById('missing', fakeDeps(null))).resolves.toBeNull();
  });

  it('updates a student by doc id', async () => {
    const deps = fakeDeps({ name: 'Min' });

    const result = await updateStudentById('student-abc', { grade: 4, class: 2 }, deps);

    expect(deps.doc).toHaveBeenCalledWith(deps.db, STUDENTS_COLLECTION, 'student-abc');
    expect(deps.updateDoc).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'doc' }),
      expect.objectContaining({ grade: 4, class: 2, updatedAt: expect.any(Date) })
    );
    expect(result).toMatchObject({ id: 'student-abc', grade: 4, class: 2 });
  });

  it('creates a student document', async () => {
    const fakeDocRef = { id: 'new-stu' };
    const deps = { ...fakeDeps(null), addDoc: vi.fn(async () => fakeDocRef) };
    const payload = { name: 'Kim', number: 5, school: 'Alpha', grade: 3, class: 2 };

    const result = await createStudent(payload, deps);

    expect(deps.collection).toHaveBeenCalledWith(deps.db, STUDENTS_COLLECTION);
    expect(deps.addDoc).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'collection' }),
      payload
    );
    expect(result).toBe(fakeDocRef);
  });

  it('queries students by conditions', async () => {
    const docs = [{ id: 'student-1', data: () => ({ name: 'Min' }) }];
    const deps = {
      db: { name: 'db' },
      collection: vi.fn((...args) => ({ kind: 'collection', args })),
      query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
      where: vi.fn((field, op, value) => ({ field, op, value })),
      getDocs: vi.fn(async () => ({ forEach: (cb) => docs.forEach(cb) })),
    };

    await expect(queryStudents([
      ['school', '==', 'Alpha'],
      ['grade', '==', 3],
      ['class', '==', 2],
    ], deps)).resolves.toEqual([{ id: 'student-1', name: 'Min' }]);

    expect(deps.collection).toHaveBeenCalledWith(deps.db, STUDENTS_COLLECTION);
    expect(deps.where).toHaveBeenCalledTimes(3);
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
          { id: 'student-a', ref: refA, data: () => ({ grade: 3 }) },
          { id: 'student-b', ref: refB, data: () => ({ grade: '3' }) },
        ],
      })),
      updateDoc: vi.fn(async () => undefined),
    };

    const updateFn = (data) => (typeof data.grade !== 'string' ? { grade: String(data.grade) } : null);

    const result = await batchUpdateStudentsByConditions([['school', '==', 'Alpha']], updateFn, deps);

    expect(deps.collection).toHaveBeenCalledWith(deps.db, STUDENTS_COLLECTION);
    expect(deps.updateDoc).toHaveBeenCalledTimes(1);
    expect(deps.updateDoc).toHaveBeenCalledWith(refA, { grade: '3' });
    expect(result).toEqual({ updatedCount: 1 });
  });
});
