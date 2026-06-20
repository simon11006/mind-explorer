import { describe, expect, it, vi } from 'vitest';
import {
  batchUpdateCounselingRecordsByConditions,
  createCounselingRecord,
  deleteCounselingRecord,
  queryCounselingRecords,
  saveCounselingRecord,
  updateCounselingRecord,
  updateCounselingRecordStatus,
} from '../../src/data/counseling-records-repository.js';

describe('counseling records repository', () => {
  it('updates a record with an arbitrary payload by id', async () => {
    const deps = {
      db: { name: 'db' },
      doc: vi.fn((...args) => ({ kind: 'doc', args })),
      updateDoc: vi.fn(async () => undefined),
    };

    await expect(updateCounselingRecord('rec-1', { date: '2026-06-20' }, deps))
      .resolves.toEqual({ id: 'rec-1', date: '2026-06-20' });
    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'counselingRecords', 'rec-1');
    expect(deps.updateDoc).toHaveBeenCalledWith(
      { kind: 'doc', args: [deps.db, 'counselingRecords', 'rec-1'] },
      { date: '2026-06-20' },
    );
  });

  it('deletes a record by id', async () => {
    const deps = {
      db: { name: 'db' },
      doc: vi.fn((...args) => ({ kind: 'doc', args })),
      deleteDoc: vi.fn(async () => undefined),
    };

    await expect(deleteCounselingRecord('rec-1', deps)).resolves.toEqual({ id: 'rec-1' });
    expect(deps.deleteDoc).toHaveBeenCalledWith({ kind: 'doc', args: [deps.db, 'counselingRecords', 'rec-1'] });
  });

  it('saves a counseling record at an explicit id', async () => {
    const deps = {
      db: { name: 'db' },
      doc: vi.fn((...args) => ({ kind: 'doc', args })),
      setDoc: vi.fn(async () => undefined),
    };

    await expect(saveCounselingRecord('rec-1', { topic: 'x' }, deps))
      .resolves.toEqual({ id: 'rec-1', topic: 'x' });
    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'counselingRecords', 'rec-1');
    expect(deps.setDoc).toHaveBeenCalledWith(
      { kind: 'doc', args: [deps.db, 'counselingRecords', 'rec-1'] },
      { topic: 'x' },
    );
  });

  it('creates a counseling record via addDoc', async () => {
    const deps = {
      db: { name: 'db' },
      collection: vi.fn((...args) => ({ kind: 'collection', args })),
      addDoc: vi.fn(async () => ({ id: 'new-rec' })),
    };

    await expect(createCounselingRecord({ topic: 'y' }, deps)).resolves.toEqual({ id: 'new-rec' });
    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'counselingRecords');
    expect(deps.addDoc).toHaveBeenCalledWith(
      { kind: 'collection', args: [deps.db, 'counselingRecords'] },
      { topic: 'y' },
    );
  });

  it('updates counseling record status with timestamp', async () => {
    const deps = {
      db: { name: 'db' },
      doc: vi.fn((...args) => ({ kind: 'doc', args })),
      updateDoc: vi.fn(async () => undefined),
    };

    await expect(updateCounselingRecordStatus('record-1', 'expired', deps, () => '2026-06-20T00:00:00.000Z'))
      .resolves.toEqual({
        id: 'record-1',
        status: 'expired',
        updatedAt: '2026-06-20T00:00:00.000Z',
      });

    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'counselingRecords', 'record-1');
    expect(deps.updateDoc).toHaveBeenCalledWith(
      { kind: 'doc', args: [deps.db, 'counselingRecords', 'record-1'] },
      { status: 'expired', updatedAt: '2026-06-20T00:00:00.000Z' }
    );
  });

  it('queries records by conditions', async () => {
    const docs = [{ id: 'rec-1', data: () => ({ school: 'A초' }) }];
    const deps = {
      db: { name: 'db' },
      collection: vi.fn((...args) => ({ kind: 'collection', args })),
      query: vi.fn((ref, ...constraints) => ({ kind: 'query', ref, constraints })),
      where: vi.fn((field, op, value) => ({ kind: 'where', field, op, value })),
      getDocs: vi.fn(async () => ({ forEach: (cb) => docs.forEach(cb) })),
    };

    await expect(queryCounselingRecords([
      ['school', '==', 'A초'],
      ['grade', '==', 3],
      ['class', '==', 1],
    ], deps)).resolves.toEqual([{ id: 'rec-1', school: 'A초' }]);

    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'counselingRecords');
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
          { id: 'rec-a', ref: refA, data: () => ({ school: 'Old' }) },
          { id: 'rec-b', ref: refB, data: () => ({ school: 'New' }) },
        ],
      })),
      updateDoc: vi.fn(async () => undefined),
    };

    const result = await batchUpdateCounselingRecordsByConditions([['school', '==', 'Old']], (data) => (
      data.school === 'Old' ? { school: 'New' } : null
    ), deps);

    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'counselingRecords');
    expect(deps.updateDoc).toHaveBeenCalledTimes(1);
    expect(deps.updateDoc).toHaveBeenCalledWith(refA, { school: 'New' });
    expect(result).toEqual({ updatedCount: 1 });
  });
});
