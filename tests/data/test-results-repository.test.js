import { describe, expect, it, vi } from 'vitest';
import {
  batchUpdateTestResultsByConditions,
  createTestResult,
  deleteTestResultsByConditions,
  fetchTestResult,
  getTestResultCollection,
  queryTestResults,
  updateTestResult,
} from '../../src/data/test-results-repository.js';

function fakeDeps() {
  return {
    db: { name: 'db' },
    collection: vi.fn((...args) => ({ kind: 'collection', args })),
    doc: vi.fn((...args) => ({ kind: 'doc', args })),
    query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
    where: vi.fn((field, op, value) => ({ field, op, value })),
    addDoc: vi.fn(async () => ({ id: 'new-id' })),
    updateDoc: vi.fn(async () => undefined),
    getDoc: vi.fn(async () => ({
      id: 'sct-1',
      exists: () => true,
      data: () => ({ score: 7 }),
    })),
    getDocs: vi.fn(async () => ({
      docs: [
        { id: 'a', data: () => ({ value: 1 }) },
        { id: 'b', data: () => ({ value: 2 }) },
      ],
    })),
  };
}

describe('test results repository', () => {
  it('maps supported test result types to Firestore collections', () => {
    expect(getTestResultCollection('sct')).toBe('sct_tests');
    expect(getTestResultCollection('htp')).toBe('htp_tests');
    expect(getTestResultCollection('personality')).toBe('personalityResults');
    expect(getTestResultCollection('relationship')).toBe('relationshipResults');
    expect(() => getTestResultCollection('unknown')).toThrow('Unknown test result type');
  });

  it('creates a test result in the selected collection', async () => {
    const deps = fakeDeps();

    const result = await createTestResult('sct', { score: 7 }, deps);

    expect(result).toEqual({ id: 'new-id' });
    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'sct_tests');
    expect(deps.addDoc).toHaveBeenCalledWith({ kind: 'collection', args: [deps.db, 'sct_tests'] }, { score: 7 });
  });

  it('updates and fetches a test result by id', async () => {
    const deps = fakeDeps();

    await expect(updateTestResult('relationship', 'rel-1', { done: true }, deps))
      .resolves.toEqual({ id: 'rel-1', done: true });
    await expect(fetchTestResult('sct', 'sct-1', deps))
      .resolves.toEqual({ id: 'sct-1', score: 7 });

    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'relationshipResults', 'rel-1');
    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'sct_tests', 'sct-1');
  });

  it('queries test results with explicit conditions', async () => {
    const deps = fakeDeps();

    const result = await queryTestResults('personality', [
      ['school', '==', 'alpha'],
      ['grade', '==', 3],
    ], deps);

    expect(result).toEqual([
      { id: 'a', value: 1 },
      { id: 'b', value: 2 },
    ]);
    expect(deps.where).toHaveBeenCalledWith('school', '==', 'alpha');
    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'personalityResults');
  });

  it('queries test results with an orderBy clause', async () => {
    const deps = { ...fakeDeps(), orderBy: vi.fn((field, direction) => ({ field, direction })) };

    const result = await queryTestResults('relationship', [
      ['school', '==', 'alpha'],
    ], deps, ['testDate', 'desc']);

    expect(result).toEqual([
      { id: 'a', value: 1 },
      { id: 'b', value: 2 },
    ]);
    expect(deps.orderBy).toHaveBeenCalledWith('testDate', 'desc');
  });

  it('deletes test results matching conditions via their refs', async () => {
    const refA = { path: 'a' };
    const refB = { path: 'b' };
    const deps = {
      ...fakeDeps(),
      getDocs: vi.fn(async () => ({
        docs: [
          { id: 'a', ref: refA, data: () => ({}) },
          { id: 'b', ref: refB, data: () => ({}) },
        ],
      })),
      deleteDoc: vi.fn(async () => undefined),
    };

    const result = await deleteTestResultsByConditions('relationship', [
      ['studentId', '==', 's1'],
      ['month', '==', '2026-06'],
    ], deps);

    expect(result).toEqual({ deletedCount: 2 });
    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'relationshipResults');
    expect(deps.deleteDoc).toHaveBeenCalledWith(refA);
    expect(deps.deleteDoc).toHaveBeenCalledWith(refB);
  });

  it('batch updates only docs where updateFn returns a truthy payload', async () => {
    const refA = { path: 'a' };
    const refB = { path: 'b' };
    const deps = {
      ...fakeDeps(),
      getDocs: vi.fn(async () => ({
        docs: [
          { id: 'a', ref: refA, data: () => ({ school: 'Alpha' }) },
          { id: 'b', ref: refB, data: () => ({ school: 'Beta' }) },
        ],
      })),
    };

    const result = await batchUpdateTestResultsByConditions('worry', [
      ['school', '==', 'Alpha'],
    ], (data) => (data.school === 'Alpha' ? { school: 'Gamma' } : null), deps);

    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'worryPosts');
    expect(deps.updateDoc).toHaveBeenCalledTimes(1);
    expect(deps.updateDoc).toHaveBeenCalledWith(refA, { school: 'Gamma' });
    expect(result).toEqual({ updatedCount: 1 });
  });
});
