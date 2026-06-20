import { describe, expect, it, vi } from 'vitest';
import {
  createPersonalityTeacherReport,
  deletePersonalityTeacherReportsByResultId,
  fetchPersonalityTeacherReportByResultId,
} from '../../src/data/personality-teacher-reports-repository.js';

function fakeDeps(docs = []) {
  return {
    db: { name: 'db' },
    collection: vi.fn((...args) => ({ kind: 'collection', args })),
    query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
    where: vi.fn((field, op, value) => ({ field, op, value })),
    addDoc: vi.fn(async () => ({ id: 'new-report' })),
    deleteDoc: vi.fn(async () => undefined),
    getDocs: vi.fn(async () => ({ docs })),
  };
}

describe('personality teacher reports repository', () => {
  it('creates a teacher report', async () => {
    const deps = fakeDeps();

    await expect(createPersonalityTeacherReport({ a: 1 }, deps)).resolves.toEqual({ id: 'new-report' });
    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'personalityTeacherReports');
    expect(deps.addDoc).toHaveBeenCalledWith({ kind: 'collection', args: [deps.db, 'personalityTeacherReports'] }, { a: 1 });
  });

  it('fetches the first report by result id', async () => {
    const deps = fakeDeps([{ id: 'r1', data: () => ({ aiAnalysis: 'x' }) }]);

    await expect(fetchPersonalityTeacherReportByResultId('test-1', deps))
      .resolves.toEqual({ id: 'r1', aiAnalysis: 'x' });
    expect(deps.where).toHaveBeenCalledWith('personalityResultId', '==', 'test-1');
  });

  it('returns null when no report matches', async () => {
    const deps = fakeDeps([]);

    await expect(fetchPersonalityTeacherReportByResultId('missing', deps)).resolves.toBeNull();
  });

  it('deletes all reports matching a result id', async () => {
    const refA = { path: 'a' };
    const refB = { path: 'b' };
    const deps = fakeDeps([
      { id: 'r1', ref: refA, data: () => ({}) },
      { id: 'r2', ref: refB, data: () => ({}) },
    ]);

    await expect(deletePersonalityTeacherReportsByResultId('test-1', deps))
      .resolves.toEqual({ deletedCount: 2 });
    expect(deps.deleteDoc).toHaveBeenCalledWith(refA);
    expect(deps.deleteDoc).toHaveBeenCalledWith(refB);
  });
});
