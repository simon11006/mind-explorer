import { describe, expect, it } from 'vitest';
import { buildAcademicReport, formatAcademicP } from '../../src/data/growth-trend-report.js';

describe('growth trend academic report', () => {
  it('formats p values in academic notation', () => {
    expect(formatAcademicP(0.001)).toBe('p < .001');
    expect(formatAcademicP(0.0472)).toBe('p = .047');
  });

  it('builds paper-ready method, validation, and group result paragraphs', () => {
    const report = buildAcademicReport({
      analysisTarget: '마음초 4학년 1반',
      prePeriod: '2026년 3월',
      postPeriod: '2026년 7월',
      totalStudents: 20,
      preParticipants: 19,
      postParticipants: 18,
      pairedN: 16,
      excludedN: 4,
      coverage: 80,
      comparisons: [{
        key: 'posRate', label: '긍정 정서 비율(%)', n: 16, insufficient: false,
        preMedian: 50, preIQR: 20, postMedian: 65, postIQR: 15,
        W: 18, p: 0.032, rawP: 0.032, adjustedP: 0.048, rankBiserial: 0.48,
        ciLow: 5, ciHigh: 20,
        significant: true, effectLabel: '중간', outcome: true, favorableChange: 'favorable',
      }],
    });

    expect(report.method).toContain('양측 정확 Wilcoxon 부호순위 검정');
    expect(report.method).toContain('Holm');
    expect(report.method).toContain('α = .05');
    expect(report.validation).toContain('완전 대응표본의 비율은 80.00%');
    expect(report.resultParagraphs[0]).toContain('사전 50.00(IQR = 20.00)');
    expect(report.resultParagraphs[0]).toContain('W = 18.00, p = .032, Holm 보정 p = .048, r_rb = 0.48');
    expect(report.resultParagraphs[0]).toContain('95% CI [5.00, 20.00]');
    expect(report.resultParagraphs[0]).toContain('긍정적인 방향');
    expect(report.fullText).toContain('집단 사전·사후 결과');
  });

  it('states when a difference is not statistically significant', () => {
    const report = buildAcademicReport({
      analysisTarget: '학급', prePeriod: '사전', postPeriod: '사후', totalStudents: 3,
      preParticipants: 3, postParticipants: 3, pairedN: 3, excludedN: 0, coverage: 100,
      comparisons: [{
        key: 'count', label: '감정 기록 수(건)', n: 3, insufficient: false,
        preMedian: 2, preIQR: 0, postMedian: 3, postIQR: 0,
        W: 0, p: 0.059, rawP: 0.059, adjustedP: 0.059, rankBiserial: 1,
        ciLow: 1, ciHigh: 1,
        significant: false, effectLabel: '큼', outcome: false, favorableChange: 'neutral',
      }],
    });
    expect(report.resultParagraphs[0]).toContain('차이는 통계적으로 유의하지 않았다');
    expect(report.resultParagraphs[0]).not.toContain('긍정적인 방향');
  });
});
