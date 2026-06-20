import { describe, expect, it, vi } from 'vitest';
import {
  EMOTIONS_COLLECTION,
  batchUpdateEmotionsByConditions,
  classEmotionDateConditions,
  deleteEmotionsByConditions,
  fetchClassEmotionRecordsByDate,
  fetchEmotionRecordById,
  emotionRecordDocId,
  queryEmotions,
  saveEmotionRecord,
  fetchStudentEmotionRecords,
  studentEmotionConditions,
} from '../../src/data/emotions-repository.js';

function fakeRef() {
  return { kind: 'ref' };
}

function fakeDeps(docs = []) {
  return {
    db: { name: 'db' },
    collection: vi.fn((...args) => ({ kind: 'collection', args })),
    query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
    where: vi.fn((field, op, value) => ({ field, op, value })),
    getDocs: vi.fn(async () => ({
      docs: docs.map((doc) => ({
        id: doc.id,
        ref: fakeRef(),
        data: () => doc.data,
      })),
    })),
    deleteDoc: vi.fn(async () => undefined),
  };
}

describe('emotions repository', () => {
  it('builds student emotion conditions', () => {
    expect(studentEmotionConditions({
      school: 'A초',
      grade: 3,
      class: '2반',
      number: 5,
    })).toEqual([
      ['school', '==', 'A초'],
      ['grade', '==', 3],
      ['class', '==', '2반'],
      ['studentNumber', '==', 5],
    ]);
  });

  it('builds class/date emotion conditions with optional filters', () => {
    expect(classEmotionDateConditions({ date: '2026-06-19', school: 'A초', grade: 3, class: '2반' })).toEqual([
      ['date', '==', '2026-06-19'],
      ['school', '==', 'A초'],
      ['grade', '==', 3],
      ['class', '==', '2반'],
    ]);
    expect(classEmotionDateConditions({ date: '2026-06-19' })).toEqual([
      ['date', '==', '2026-06-19'],
    ]);
  });

  it('fetches student emotion records from Firestore deps', async () => {
    const deps = fakeDeps([{ id: 'e1', data: { emotion: '기뻐' } }]);

    const result = await fetchStudentEmotionRecords({
      school: 'A초',
      grade: 3,
      class: '2반',
      number: 5,
    }, deps);

    expect(deps.collection).toHaveBeenCalledWith(deps.db, EMOTIONS_COLLECTION);
    expect(deps.where.mock.calls).toEqual([
      ['school', '==', 'A초'],
      ['grade', '==', 3],
      ['class', '==', '2반'],
      ['studentNumber', '==', 5],
    ]);
    expect(result).toEqual([{ id: 'e1', emotion: '기뻐' }]);
  });

  it('fetches class emotion records for one date', async () => {
    const deps = fakeDeps([{ id: 'e2', data: { date: '2026-06-19' } }]);

    const result = await fetchClassEmotionRecordsByDate({
      date: '2026-06-19',
      school: 'A초',
    }, deps);

    expect(deps.where.mock.calls).toEqual([
      ['date', '==', '2026-06-19'],
      ['school', '==', 'A초'],
    ]);
    expect(result).toEqual([{ id: 'e2', date: '2026-06-19' }]);
  });

  it('saves emotion records by stable document id', async () => {
    const deps = {
      db: { name: 'db' },
      doc: vi.fn((...args) => ({ kind: 'doc', args })),
      setDoc: vi.fn(async () => undefined),
    };
    const args = {
      school: 'alpha',
      grade: 3,
      class: '2',
      number: 5,
      date: '2026-06-20',
      payload: { emotion: 'happy' },
    };

    expect(emotionRecordDocId(args)).toBe('alpha_3_2_5_2026-06-20');
    await expect(saveEmotionRecord(args, deps)).resolves.toEqual({
      id: 'alpha_3_2_5_2026-06-20',
      emotion: 'happy',
    });
    expect(deps.doc).toHaveBeenCalledWith(deps.db, EMOTIONS_COLLECTION, 'alpha_3_2_5_2026-06-20');
    expect(deps.setDoc).toHaveBeenCalledWith({ kind: 'doc', args: [deps.db, EMOTIONS_COLLECTION, 'alpha_3_2_5_2026-06-20'] }, { emotion: 'happy' });
  });

  it('fetches one emotion record by document id', async () => {
    const deps = {
      db: { name: 'db' },
      doc: vi.fn((...args) => ({ kind: 'doc', args })),
      getDoc: vi.fn(async () => ({
        exists: () => true,
        data: () => ({ emotion: 'happy' }),
      })),
    };

    await expect(fetchEmotionRecordById('emotion-id', deps)).resolves.toEqual({
      id: 'emotion-id',
      emotion: 'happy',
    });
    expect(deps.doc).toHaveBeenCalledWith(deps.db, EMOTIONS_COLLECTION, 'emotion-id');
  });

  it('returns null when an emotion record document is missing', async () => {
    const deps = {
      db: { name: 'db' },
      doc: vi.fn((...args) => ({ kind: 'doc', args })),
      getDoc: vi.fn(async () => ({ exists: () => false })),
    };

    await expect(fetchEmotionRecordById('missing-id', deps)).resolves.toBeNull();
  });

  it('deletes all emotions matching conditions', async () => {
    const docs = [{ id: 'e1', data: {} }, { id: 'e2', data: {} }];
    const deps = fakeDeps(docs);

    const result = await deleteEmotionsByConditions([['school', '==', 'Alpha']], deps);

    expect(deps.collection).toHaveBeenCalledWith(deps.db, EMOTIONS_COLLECTION);
    expect(deps.where).toHaveBeenCalledWith('school', '==', 'Alpha');
    expect(deps.deleteDoc).toHaveBeenCalledTimes(2);
    expect(result).toEqual({ deletedCount: 2 });
  });

  it('returns deletedCount 0 when no emotions match', async () => {
    const deps = fakeDeps([]);
    const result = await deleteEmotionsByConditions([['school', '==', 'Nobody']], deps);
    expect(result).toEqual({ deletedCount: 0 });
    expect(deps.deleteDoc).not.toHaveBeenCalled();
  });

  it('queries emotions by conditions with optional orderBy', async () => {
    const deps = {
      ...fakeDeps([{ id: 'e1', data: { date: '2026-06-01' } }]),
      orderBy: vi.fn((field, direction) => ({ kind: 'orderBy', field, direction })),
    };

    const result = await queryEmotions([['school', '==', 'A초']], deps, ['date', 'asc']);

    expect(deps.collection).toHaveBeenCalledWith(deps.db, EMOTIONS_COLLECTION);
    expect(deps.where).toHaveBeenCalledWith('school', '==', 'A초');
    expect(deps.orderBy).toHaveBeenCalledWith('date', 'asc');
    expect(result).toEqual([{ id: 'e1', date: '2026-06-01' }]);
  });

  it('batch updates only docs where updateFn returns a truthy payload', async () => {
    const refA = { kind: 'ref', id: 'a' };
    const refB = { kind: 'ref', id: 'b' };
    const deps = {
      db: { name: 'db' },
      collection: vi.fn((...args) => ({ kind: 'collection', args })),
      query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
      where: vi.fn((field, op, value) => ({ field, op, value })),
      getDocs: vi.fn(async () => ({
        docs: [
          { id: 'e1', ref: refA, data: () => ({ school: 'Old' }) },
          { id: 'e2', ref: refB, data: () => ({ school: 'New' }) },
        ],
      })),
      updateDoc: vi.fn(async () => undefined),
    };

    const result = await batchUpdateEmotionsByConditions([['school', '==', 'Old']], (data) => (
      data.school === 'Old' ? { school: 'New' } : null
    ), deps);

    expect(deps.collection).toHaveBeenCalledWith(deps.db, EMOTIONS_COLLECTION);
    expect(deps.updateDoc).toHaveBeenCalledTimes(1);
    expect(deps.updateDoc).toHaveBeenCalledWith(refA, { school: 'New' });
    expect(result).toEqual({ updatedCount: 1 });
  });
});
