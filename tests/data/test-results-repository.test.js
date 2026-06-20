import { describe, expect, it, vi } from 'vitest';
import {
  createTestResult,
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
});
