import { describe, expect, it, vi } from 'vitest';
import { updateCounselingRecordStatus } from '../../src/data/counseling-records-repository.js';

describe('counseling records repository', () => {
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
