import { describe, expect, it, vi } from 'vitest';
import { saveCounselingRequest } from '../../src/data/counseling-requests-repository.js';

describe('counseling requests repository', () => {
  it('saves requests by explicit id', async () => {
    const deps = {
      db: { name: 'db' },
      doc: vi.fn((...args) => ({ kind: 'doc', args })),
      setDoc: vi.fn(async () => undefined),
    };

    await expect(saveCounselingRequest('request-1', { status: 'requested' }, deps))
      .resolves.toEqual({ id: 'request-1', status: 'requested' });

    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'counselingRequests', 'request-1');
    expect(deps.setDoc).toHaveBeenCalledWith({ kind: 'doc', args: [deps.db, 'counselingRequests', 'request-1'] }, { status: 'requested' });
  });
});
