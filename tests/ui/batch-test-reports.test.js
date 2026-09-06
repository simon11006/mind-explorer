// "일괄 보고서 생성하기" 버튼이 PITR/KFD 교사 분석을 빠뜨리던 문제(2026-09-06) — 학급 전체를
// 순회하며 아직 teacherAnalysis가 없는 검사만 생성하는 배치 래퍼를 검증한다.
import { describe, it, expect, vi, afterEach } from 'vitest';

const mockGeneratePitr = vi.hoisted(() => vi.fn());
vi.mock('../../src/ui/teacher-pitr/pitr-teacher-analysis.js', () => ({
  generatePitrTeacherAnalysis: mockGeneratePitr,
}));
vi.mock('../../src/ui/pitr-module/pitr-flow-logic.js', () => ({
  callPitrGemini: vi.fn(),
}));

const mockGenerateKfd = vi.hoisted(() => vi.fn());
vi.mock('../../src/ui/teacher-kfd/kfd-teacher-analysis.js', () => ({
  generateKfdTeacherAnalysis: mockGenerateKfd,
}));
vi.mock('../../src/ui/kfd-module/kfd-flow-logic.js', () => ({
  callKfdGemini: vi.fn(),
}));

const mockQueryTestResults = vi.hoisted(() => vi.fn());
vi.mock('../../src/data/test-results-repository.js', () => ({
  queryTestResults: mockQueryTestResults,
}));

import { processPitrBatchReports, processKfdBatchReports } from '../../src/ui/teacher-tests/batchTestReports.js';

const identity = { school: '한국초', grade: '4', classNum: '1' };

afterEach(() => {
  vi.clearAllMocks();
});

describe('processPitrBatchReports', () => {
  it('teacherAnalysis가 없는 학생의 최신 PITR 검사만 생성 대상으로 삼는다', async () => {
    mockQueryTestResults.mockResolvedValue([
      { id: 't1', student: { number: 1, name: '권율' }, drawing: { pitr: 'x' }, testDate: '2026-08-01' },
      { id: 't2', student: { number: 1, name: '권율' }, drawing: { pitr: 'x' }, testDate: '2026-09-01' }, // 최신
      { id: 't3', student: { number: 2, name: '지우' }, drawing: { pitr: 'x' }, testDate: '2026-09-01', teacherAnalysis: { summary: '이미 있음' } },
    ]);
    mockGeneratePitr.mockResolvedValue({ summary: '생성됨' });

    const processed = await processPitrBatchReports(identity, {}, () => {});

    expect(processed).toBe(1);
    expect(mockGeneratePitr).toHaveBeenCalledTimes(1);
    expect(mockGeneratePitr.mock.calls[0][0].id).toBe('t2'); // 권율의 최신 검사만
  }, 10000);

  it('대상이 없으면 AI를 호출하지 않고 0을 반환한다', async () => {
    mockQueryTestResults.mockResolvedValue([
      { id: 't1', student: { number: 1 }, drawing: { pitr: 'x' }, teacherAnalysis: { summary: '이미 있음' } },
    ]);
    const processed = await processPitrBatchReports(identity, {}, () => {});
    expect(processed).toBe(0);
    expect(mockGeneratePitr).not.toHaveBeenCalled();
  });

  it('그림 없는 빈 문서는 대상에서 제외한다', async () => {
    mockQueryTestResults.mockResolvedValue([
      { id: 't1', student: { number: 1 } }, // drawing 없음
    ]);
    const processed = await processPitrBatchReports(identity, {}, () => {});
    expect(processed).toBe(0);
    expect(mockGeneratePitr).not.toHaveBeenCalled();
  });
});

describe('processKfdBatchReports', () => {
  it('teacherAnalysis가 없는 학생의 최신 KFD 검사만 생성 대상으로 삼는다', async () => {
    mockQueryTestResults.mockResolvedValue([
      { id: 'k1', studentInfo: { number: 1, name: '권율' }, drawing: 'x', timestamp: '2026-08-01' },
      { id: 'k2', studentInfo: { number: 1, name: '권율' }, drawing: 'x', timestamp: '2026-09-01' },
    ]);
    mockGenerateKfd.mockResolvedValue({ summary: '생성됨' });

    const processed = await processKfdBatchReports(identity, {}, () => {});

    expect(processed).toBe(1);
    expect(mockGenerateKfd.mock.calls[0][0].id).toBe('k2');
  });

  it('AI 분석이 null을 반환하면(실패) 처리 개수에 포함하지 않는다', async () => {
    mockQueryTestResults.mockResolvedValue([
      { id: 'k1', studentInfo: { number: 1, name: '권율' }, drawing: 'x', timestamp: '2026-09-01' },
    ]);
    mockGenerateKfd.mockResolvedValue(null);

    const processed = await processKfdBatchReports(identity, {}, () => {});
    expect(processed).toBe(0);
  });
});
