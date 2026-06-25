import { describe, it, expect } from 'vitest';
import { calculateBasicHTPRisk, cleanAIResponse } from '../../src/data/htp-teacher-analysis.js';
import { getRiskLevelFromScore } from '../../src/data/comprehensive-score.js';

describe('calculateBasicHTPRisk', () => {
  it('returns the "no analysis data" default when test or analysis is missing', () => {
    expect(calculateBasicHTPRisk(null, getRiskLevelFromScore)).toEqual({
      level: 'excellent', score: 7, details: '분석 데이터 없음',
    });
    expect(calculateBasicHTPRisk({}, getRiskLevelFromScore)).toEqual({
      level: 'excellent', score: 7, details: '분석 데이터 없음',
    });
  });

  it('lowers the score for severe negative indicators', () => {
    const result = calculateBasicHTPRisk({ analysis: '자해 위험이 있어 보이며 심각한 우울 징후를 보입니다' }, getRiskLevelFromScore);
    expect(result.score).toBeLessThan(6);
    expect(result.indicatorCount).toBeGreaterThan(0);
  });

  it('raises the score for positive indicators', () => {
    const result = calculateBasicHTPRisk({ analysis: '창의적이고 안정적이며 균형잡힌 건강한 모습을 보입니다' }, getRiskLevelFromScore);
    expect(result.score).toBeGreaterThan(6);
  });

  it('clamps the score to the 1-10 range', () => {
    const veryNegative = '심각한 우울 자해 폭력적 해리 우울 불안 위축 공격적 고립';
    const result = calculateBasicHTPRisk({ analysis: veryNegative }, getRiskLevelFromScore);
    expect(result.score).toBeGreaterThanOrEqual(1);
    expect(result.score).toBeLessThanOrEqual(10);
  });

  it('reports "정상 발달 범위" when no indicators are found', () => {
    const result = calculateBasicHTPRisk({ analysis: '평범한 그림입니다' }, getRiskLevelFromScore);
    expect(result.details).toBe('정상 발달 범위');
    expect(result.indicatorCount).toBe(0);
  });

  it('falls back to "normal" risk level when no scoring function is provided', () => {
    const result = calculateBasicHTPRisk({ analysis: '평범한 그림입니다' }, undefined);
    expect(result.level).toBe('normal');
  });

  it('routes the final score through the injected risk-level function', () => {
    const result = calculateBasicHTPRisk({ analysis: '창의적이고 안정적입니다' }, getRiskLevelFromScore);
    expect(result.level).toBe(getRiskLevelFromScore(result.score));
  });
});

describe('cleanAIResponse', () => {
  it('removes the "계산 공식" formula block', () => {
    const text = '📊 **계산 공식**: 점수 = a + b\n\n실제 분석 내용';
    expect(cleanAIResponse(text)).not.toContain('계산');
    expect(cleanAIResponse(text)).toContain('실제 분석 내용');
  });

  it('removes "[X점]" bracket placeholders', () => {
    const text = '학생의 점수는 [7점] 입니다';
    expect(cleanAIResponse(text)).not.toMatch(/\[\d*점\]/);
  });

  it('collapses 3+ consecutive newlines down to 2', () => {
    const text = 'A\n\n\n\nB';
    expect(cleanAIResponse(text)).toBe('A\n\nB');
  });

  it('preserves "학생은" wording inside the 종합 의견 (summary) section', () => {
    const text = '**8. 종합 의견**\n민수 학생은 전반적으로 안정적입니다.';
    const result = cleanAIResponse(text);
    expect(result).toContain('학생은');
  });

  it('trims leading/trailing whitespace', () => {
    expect(cleanAIResponse('   내용   ')).toBe('내용');
  });
});
