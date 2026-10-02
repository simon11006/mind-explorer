import { describe, it, expect } from 'vitest';
import { summarizeGroupChange } from '../../src/data/growth-trend-summary.js';

/*
 * 성장 추이 분석 '핵심 결론'. 주 분석인 4영역 구성비는 방향(outcome)을 정하지 않는데, 예전 코드는
 * 방향을 정한 지표만 세어서 자료가 충분해도 늘 "참여한 학생이 부족하여 결론을 내릴 수 없습니다"라고
 * 나왔다(2026-10-02, 위 칸에는 "집단 비교 가능"이라고 나와 서로 어긋남).
 */
describe('summarizeGroupChange', () => {
  const result = (label, significant, extra = {}) => ({ label, significant, ...extra });

  it('분석할 수 있는 지표가 하나도 없을 때만 "학생 부족"이다', () => {
    expect(summarizeGroupChange([])).toEqual({ kind: 'insufficient' });
    expect(summarizeGroupChange(null)).toEqual({ kind: 'insufficient' });
  });

  it('방향을 정하지 않는 지표뿐이어도, 유의한 차이가 있으면 그 지표를 말한다', () => {
    const summary = summarizeGroupChange([
      result('편안&에너지↑ 비율(%)', false),
      result('표현한 감정 종류 수', true),
      result('감정 기록 수(건)', true),
    ]);
    expect(summary).toEqual({ kind: 'neutral', analyzed: 3, labels: ['표현한 감정 종류 수', '감정 기록 수(건)'] });
  });

  it('유의한 차이가 없으면 "확인되지 않았다"', () => {
    expect(summarizeGroupChange([result('편안 영역 비율(%)', false), result('불편 영역 비율(%)', false)]))
      .toEqual({ kind: 'none', analyzed: 2 });
  });

  it('방향을 정한 지표가 있으면 긍정·주의 방향을 센다(예전 동작 그대로)', () => {
    const summary = summarizeGroupChange([
      result('긍정 정서 비율(%)', true, { outcome: true, favorableChange: 'favorable' }),
      result('부정 정서 비율(%)', true, { outcome: true, favorableChange: 'unfavorable' }),
      result('평균 강도', false, { outcome: true, favorableChange: 'neutral' }),
      result('표현한 감정 종류 수', true),
    ]);
    expect(summary).toEqual({ kind: 'directional', favorable: 1, unfavorable: 1, stable: 1 });
    expect(summarizeGroupChange([result('긍정 정서 비율(%)', false, { outcome: true })])).toEqual({ kind: 'none', analyzed: 1 });
  });
});
