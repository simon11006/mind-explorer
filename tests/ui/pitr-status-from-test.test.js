import { describe, it, expect, vi } from 'vitest';

vi.mock('../../src/app/firebase.js', () => ({
  db: {}, collection: vi.fn(), query: vi.fn(), where: vi.fn(), getDocs: vi.fn(),
}));

const { pitrStatusFromTest } = await import('../../src/ui/teacher-tests/usePitrStatuses.js');

/*
 * 검사 결과 표의 '빗속의 사람' 칸. 교사용 보고서가 아직 없는데도 위험도 칩(성장중/관심 필요)이
 * 떠서, 눌러 보면 그제야 AI 분석이 시작됐다. 학생이 검사를 마칠 때 저장되는 기본 분석은
 * 교사용 보고서가 아니다.
 */
describe('pitrStatusFromTest', () => {
  it('학생용 기본 분석만 있으면 아직 생성되지 않은 것이다(위험도도 없음)', () => {
    const status = pitrStatusFromTest({
      id: 't1',
      analysis: { teacherReport: { summary: '기본 요약' }, riskSignals: { level: 'attention' } },
    });
    expect(status.pitrReportGenerated).toBe(false);
    expect(status.pitrRiskLevel).toBeNull();
    expect(status.pitr).toBe(true);
  });

  it('교사용 보고서가 저장돼 있으면 생성된 것이고 그 위험도를 쓴다', () => {
    const status = pitrStatusFromTest({ id: 't1', teacherAnalysis: { riskLevel: 'good' } });
    expect(status.pitrReportGenerated).toBe(true);
    expect(status.pitrRiskLevel).toBe('good');
  });
});
