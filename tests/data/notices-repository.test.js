import { describe, expect, it, vi } from 'vitest';
import {
  addNoticeHistory,
  deleteNoticeHistoryEntry,
  deleteSystemNotice,
  saveSystemNotice,
  updateNoticeHistoryEntry,
  updateSystemNotice,
} from '../../src/data/notices-repository.js';

function fakeDeps() {
  return {
    db: { name: 'db' },
    collection: vi.fn((...args) => ({ kind: 'collection', args })),
    doc: vi.fn((...args) => ({ kind: 'doc', args })),
    setDoc: vi.fn(async () => undefined),
    updateDoc: vi.fn(async () => undefined),
    deleteDoc: vi.fn(async () => undefined),
    addDoc: vi.fn(async () => ({ id: 'hist-1' })),
  };
}

describe('notices repository', () => {
  it('saves the single system/notice document', async () => {
    const deps = fakeDeps();

    await expect(saveSystemNotice({ title: 't' }, deps)).resolves.toEqual({ title: 't' });
    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'system', 'notice');
    expect(deps.setDoc).toHaveBeenCalledWith({ kind: 'doc', args: [deps.db, 'system', 'notice'] }, { title: 't' });
  });

  it('updates and deletes the system notice', async () => {
    const deps = fakeDeps();

    await expect(updateSystemNotice({ isActive: false }, deps)).resolves.toEqual({ isActive: false });
    expect(deps.updateDoc).toHaveBeenCalledWith({ kind: 'doc', args: [deps.db, 'system', 'notice'] }, { isActive: false });

    await expect(deleteSystemNotice(deps)).resolves.toEqual({ ok: true });
    expect(deps.deleteDoc).toHaveBeenCalledWith({ kind: 'doc', args: [deps.db, 'system', 'notice'] });
  });

  it('adds, updates, and deletes notice history entries', async () => {
    const deps = fakeDeps();

    await expect(addNoticeHistory({ title: 't' }, deps)).resolves.toEqual({ id: 'hist-1' });
    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'noticeHistory');

    await expect(updateNoticeHistoryEntry('h1', { isActive: true }, deps))
      .resolves.toEqual({ id: 'h1', isActive: true });
    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'noticeHistory', 'h1');

    await expect(deleteNoticeHistoryEntry('h1', deps)).resolves.toEqual({ id: 'h1' });
    expect(deps.deleteDoc).toHaveBeenCalledWith({ kind: 'doc', args: [deps.db, 'noticeHistory', 'h1'] });
  });
});
