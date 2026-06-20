import { describe, expect, it, vi } from 'vitest';
import {
  createWorryPost,
  deleteWorryPost,
  updateWorryPost,
} from '../../src/data/worry-posts-repository.js';

function fakeDeps() {
  return {
    db: { name: 'db' },
    collection: vi.fn((...args) => ({ kind: 'collection', args })),
    doc: vi.fn((...args) => ({ kind: 'doc', args })),
    addDoc: vi.fn(async () => ({ id: 'post-1' })),
    updateDoc: vi.fn(async () => undefined),
    deleteDoc: vi.fn(async () => undefined),
  };
}

describe('worry posts repository', () => {
  it('creates posts in worryPosts', async () => {
    const deps = fakeDeps();

    await expect(createWorryPost({ title: 'hello' }, deps)).resolves.toEqual({ id: 'post-1' });

    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'worryPosts');
    expect(deps.addDoc).toHaveBeenCalledWith({ kind: 'collection', args: [deps.db, 'worryPosts'] }, { title: 'hello' });
  });

  it('updates and deletes posts by id', async () => {
    const deps = fakeDeps();

    await expect(updateWorryPost('post-1', { solved: true }, deps)).resolves.toEqual({ id: 'post-1', solved: true });
    await expect(deleteWorryPost('post-1', deps)).resolves.toEqual({ id: 'post-1' });

    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'worryPosts', 'post-1');
    expect(deps.updateDoc).toHaveBeenCalled();
    expect(deps.deleteDoc).toHaveBeenCalled();
  });
});
