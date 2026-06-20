import { describe, expect, it, vi } from 'vitest';
import {
  createCounselingRecord,
  saveCounselingRecord,
  updateCounselingRecordStatus,
} from '../../src/data/counseling-records-repository.js';

describe('counseling records repository', () => {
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
});
