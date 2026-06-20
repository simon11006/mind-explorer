import { describe, expect, it, vi } from 'vitest';
import {
  deleteCounselingRequest,
  queryCounselingRequests,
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

  it('queries requests by conditions with optional orderBy', async () => {
    const docs = [{ id: 'req-1', data: () => ({ school: 'A초' }) }];
    const deps = {
      db: { name: 'db' },
      collection: vi.fn((...args) => ({ kind: 'collection', args })),
      query: vi.fn((ref, ...constraints) => ({ kind: 'query', ref, constraints })),
      where: vi.fn((field, op, value) => ({ kind: 'where', field, op, value })),
      orderBy: vi.fn((field, direction) => ({ kind: 'orderBy', field, direction })),
      getDocs: vi.fn(async () => ({ forEach: (cb) => docs.forEach(cb) })),
    };

    await expect(queryCounselingRequests([['school', '==', 'A초']], deps, ['date', 'desc']))
      .resolves.toEqual([{ id: 'req-1', school: 'A초' }]);

    expect(deps.where).toHaveBeenCalledWith('school', '==', 'A초');
    expect(deps.orderBy).toHaveBeenCalledWith('date', 'desc');
  });

  it('queries requests without orderBy when not provided', async () => {
    const deps = {
      db: { name: 'db' },
      collection: vi.fn((...args) => ({ kind: 'collection', args })),
      query: vi.fn((ref, ...constraints) => ({ kind: 'query', ref, constraints })),
      where: vi.fn((field, op, value) => ({ kind: 'where', field, op, value })),
      getDocs: vi.fn(async () => ({ forEach: () => {} })),
    };

    await expect(queryCounselingRequests([], deps)).resolves.toEqual([]);
    expect(deps.where).not.toHaveBeenCalled();
  });
});
