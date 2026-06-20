import { describe, expect, it, vi } from 'vitest';
import {
  deleteCounselingRequest,
  saveCounselingRequest,
  updateCounselingRequest,
} from '../../src/data/counseling-requests-repository.js';

describe('counseling requests repository', () => {
  it('deletes a request by explicit id', async () => {
    const deps = {
      db: { name: 'db' },
      doc: vi.fn((...args) => ({ kind: 'doc', args })),
      deleteDoc: vi.fn(async () => undefined),
    };

    await expect(deleteCounselingRequest('request-1', deps)).resolves.toEqual({ id: 'request-1' });
    expect(deps.deleteDoc).toHaveBeenCalledWith({ kind: 'doc', args: [deps.db, 'counselingRequests', 'request-1'] });
  });

  it('updates a request by explicit id', async () => {
    const deps = {
      db: { name: 'db' },
      doc: vi.fn((...args) => ({ kind: 'doc', args })),
      updateDoc: vi.fn(async () => undefined),
    };

    await expect(updateCounselingRequest('request-1', { status: 'scheduled' }, deps))
      .resolves.toEqual({ id: 'request-1', status: 'scheduled' });
    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'counselingRequests', 'request-1');
    expect(deps.updateDoc).toHaveBeenCalledWith(
      { kind: 'doc', args: [deps.db, 'counselingRequests', 'request-1'] },
      { status: 'scheduled' },
    );
  });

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
