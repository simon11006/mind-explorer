import { describe, expect, it, vi } from 'vitest';
import { queryResourcePosts } from '../../src/data/resource-share-repository.js';

describe('resource share repository', () => {
  it('queries posts with orderBy', async () => {
    const docs = [{ id: 'post-1', data: () => ({ title: 'hello' }) }];
    const deps = {
      db: { name: 'db' },
      collection: vi.fn((...args) => ({ kind: 'collection', args })),
      query: vi.fn((ref, ...constraints) => ({ kind: 'query', ref, constraints })),
      where: vi.fn((field, op, value) => ({ kind: 'where', field, op, value })),
      orderBy: vi.fn((field, direction) => ({ kind: 'orderBy', field, direction })),
      getDocs: vi.fn(async () => ({ forEach: (cb) => docs.forEach(cb) })),
    };

    await expect(queryResourcePosts([], deps, ['createdAt', 'desc']))
      .resolves.toEqual([{ id: 'post-1', title: 'hello' }]);

    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'resourceShare');
    expect(deps.orderBy).toHaveBeenCalledWith('createdAt', 'desc');
  });

  it('queries posts without orderBy when not provided', async () => {
    const deps = {
      db: { name: 'db' },
      collection: vi.fn((...args) => ({ kind: 'collection', args })),
      query: vi.fn((ref, ...constraints) => ({ kind: 'query', ref, constraints })),
      getDocs: vi.fn(async () => ({ forEach: () => {} })),
    };

    await expect(queryResourcePosts([], deps)).resolves.toEqual([]);
  });
});
