import { readFileSync } from 'node:fs';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import { describe, expect, it, vi } from 'vitest';
import {
  REPORT_CACHE_COLLECTIONS,
  deleteReportCacheDoc,
  fetchReportCacheDoc,
  queryReportCacheDocs,
  saveReportCacheDoc,
  comprehensiveReportId, deleteComprehensiveReportOf,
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

describe('종합보고서는 주인이 확실한 것만 지운다', () => {
  const mine = { school: '가 초등학교', grade: 4, class: '1', number: 3 };

  const setup = () => {
    const fs = createFakeFirestore();
    fs.seed({
      comprehensive_reports: {
        'comprehensive_가초등학교_4_1_3': { studentNumber: 3 },
        'comprehensive_나초등학교_4_1_3': { studentNumber: 3 },
        'comprehensive_가초등학교_4_2_3': { studentNumber: 3 },
        comprehensive_3: { studentNumber: 3 },
      },
    });
    return { fs, ids: () => Object.keys(JSON.parse(fs.serialize()).comprehensive_reports).sort() };
  };

  it('학교·학년·반·번호로 문서 ID를 만들고, 빈 값이 있으면 만들지 않는다', () => {
    expect(comprehensiveReportId(mine)).toBe('comprehensive_가초등학교_4_1_3');
    ['school', 'grade', 'class', 'number'].forEach((key) => {
      expect(comprehensiveReportId({ ...mine, [key]: '' }), key).toBeNull();
    });
  });

  it('다른 학교·다른 반의 같은 번호 보고서는 지우지 않는다', async () => {
    const { fs, ids } = setup();
    expect(await deleteComprehensiveReportOf(mine, fs)).toBe(1);
    expect(ids()).toEqual([
      'comprehensive_3', 'comprehensive_가초등학교_4_2_3', 'comprehensive_나초등학교_4_1_3',
    ]);
    expect(await deleteComprehensiveReportOf(mine, fs)).toBe(0);
  });

  it('학생 정보가 없으면 아무것도 지우지 않는다', async () => {
    const { fs, ids } = setup();
    const before = ids();
    expect(await deleteComprehensiveReportOf(null, fs)).toBe(0);
    expect(await deleteComprehensiveReportOf({ number: 3 }, fs)).toBe(0);
    expect(ids()).toEqual(before);
  });

  it('검사 결과 탭은 번호만으로 종합보고서를 찾거나 불러오지 않는다', () => {
    const source = readFileSync('src/ui/teacher-overview/overview-classic.js', 'utf8');
    expect(source).not.toContain('loadComprehensiveReport(studentNumber, null)');
    expect(source).not.toContain('queryReportCacheDocsPreferRepo("comprehensive_reports"');
  });
});
