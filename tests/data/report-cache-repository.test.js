import { describe, expect, it, vi } from 'vitest';
import {
  REPORT_CACHE_COLLECTIONS,
  deleteReportCacheDoc,
  fetchReportCacheDoc,
  queryReportCacheDocs,
  saveReportCacheDoc,
} from '../../src/data/report-cache-repository.js';

function fakeDeps(overrides = {}) {
  return {
    db: { name: 'db' },
    collection: vi.fn((...args) => ({ kind: 'collection', args })),
    doc: vi.fn((...args) => ({ kind: 'doc', args })),
    query: vi.fn((ref, ...conditions) => ({ ref, conditions })),
    where: vi.fn((field, op, value) => ({ field, op, value })),
    setDoc: vi.fn(async () => undefined),
    deleteDoc: vi.fn(async () => undefined),
    getDoc: vi.fn(async () => ({
      id: 'doc-1',
      exists: () => true,
      data: () => ({ analysisResult: { ok: true } }),
    })),
    getDocs: vi.fn(async () => ({
      docs: [
        { id: 'a', data: () => ({ studentNumber: 1 }) },
        { id: 'b', data: () => ({ studentNumber: 2 }) },
      ],
    })),
    ...overrides,
  };
}

describe('report cache repository', () => {
  it('exposes the supported cache collection names', () => {
    expect(REPORT_CACHE_COLLECTIONS.aiAnalysis).toBe('ai_analysis_results');
    expect(REPORT_CACHE_COLLECTIONS.comprehensiveReport).toBe('comprehensive_reports');
  });

  it('saves a cache doc with merge:false at the given id', async () => {
    const deps = fakeDeps();

    const result = await saveReportCacheDoc('ai_analysis_results', 'doc-1', { value: 1 }, deps);

    expect(result).toEqual({ id: 'doc-1' });
    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'ai_analysis_results', 'doc-1');
    expect(deps.setDoc).toHaveBeenCalledWith(
      { kind: 'doc', args: [deps.db, 'ai_analysis_results', 'doc-1'] },
      { value: 1 },
      { merge: false },
    );
  });

  it('fetches an existing cache doc as a flattened object', async () => {
    const deps = fakeDeps();

    await expect(fetchReportCacheDoc('comprehensive_reports', 'doc-1', deps))
      .resolves.toEqual({ id: 'doc-1', analysisResult: { ok: true } });
    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'comprehensive_reports', 'doc-1');
  });

  it('returns null when the cache doc is missing', async () => {
    const deps = fakeDeps({
      getDoc: vi.fn(async () => ({ exists: () => false })),
    });

    await expect(fetchReportCacheDoc('ai_analysis_results', 'missing', deps))
      .resolves.toBeNull();
  });

  it('deletes a cache doc by id', async () => {
    const deps = fakeDeps();

    const result = await deleteReportCacheDoc('ai_analysis_results', 'doc-1', deps);

    expect(result).toEqual({ id: 'doc-1' });
    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'ai_analysis_results', 'doc-1');
    expect(deps.deleteDoc).toHaveBeenCalledWith({ kind: 'doc', args: [deps.db, 'ai_analysis_results', 'doc-1'] });
  });

  it('queries cache docs with explicit conditions', async () => {
    const deps = fakeDeps();

    const result = await queryReportCacheDocs('comprehensive_reports', [
      ['studentNumber', '==', 1],
    ], deps);

    expect(result).toEqual([
      { id: 'a', studentNumber: 1 },
      { id: 'b', studentNumber: 2 },
    ]);
    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'comprehensive_reports');
    expect(deps.where).toHaveBeenCalledWith('studentNumber', '==', 1);
  });
});
