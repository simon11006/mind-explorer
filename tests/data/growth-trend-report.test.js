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
      preOnlyN: 0,
      postOnlyN: 4,
      coverage: 80,
      comparisons: [{
        key: 'composition-posRate', label: '긍정 정서 비율(%)', insufficient: false,
        preN: 19, postN: 18, pairedN: 16, preOnlyN: 3, postOnlyN: 2,
        preMean: 50, preSD: 12, postMean: 60, postSD: 14, diffMean: 10,
        t: 2.1, df: 18.5, rawP: 0.049, adjustedP: 0.049, hedgesG: 0.72,
        ciLow: 0.01, ciHigh: 19.99, significant: true,
        testName: 'Welch형 부분중첩 표본 t 검정',
      }],
      pairedComparisons: [{
        key: 'posRate', label: '긍정 정서 비율(%)', n: 16, insufficient: false,
        preMedian: 50, preIQR: 20, postMedian: 65, postIQR: 15,
        W: 18, p: 0.032, rawP: 0.032, adjustedP: 0.048, rankBiserial: 0.48,
        ciLow: 5, ciHigh: 20,
        significant: true, effectLabel: '중간', outcome: true, favorableChange: 'favorable',
      }],
    });

    expect(report.method).toContain('Welch형 부분중첩 표본 t 검정');
    expect(report.method).toContain('Welch 독립표본 t 검정');
    expect(report.method).toContain('Holm');
    expect(report.method).toContain('α = .05');
    expect(report.validation).toContain('사전 집단은 19명, 사후 집단은 18명');
    expect(report.validation).toContain('사후만 관측된 4명도 주 집단 분석에 포함');
    expect(report.resultParagraphs[0]).toContain('사전 전체 19명');
    expect(report.resultParagraphs[0]).toContain('사후 전체 18명');
    expect(report.resultParagraphs[0]).toContain('Hedges\' g = 0.72');
    expect(report.fullText).toContain('집단 사전·사후 결과');
    expect(report.pairedText).toContain('지속 재학생만을 대상으로 정확 대응검정');
    expect(report.pairedText).toContain('W = 18.00, p = .032');
    expect(report.fullText).toContain('지속 재학생 참고 분석');
  });

  it('states when a difference is not statistically significant', () => {
    const report = buildAcademicReport({
      analysisTarget: '학급', prePeriod: '사전', postPeriod: '사후', totalStudents: 3,
      preParticipants: 3, postParticipants: 3, pairedN: 3, coverage: 100,
      comparisons: [{
        key: 'count', label: '감정 기록 수(건)', insufficient: false,
        preN: 3, postN: 3, pairedN: 3, preOnlyN: 0, postOnlyN: 0,
        preMean: 2, preSD: 1, postMean: 3, postSD: 1, diffMean: 1,
        t: 1, df: 2, rawP: 0.059, adjustedP: 0.059, hedgesG: 0.5,
        ciLow: 1, ciHigh: 1,
        significant: false, testName: '대응표본 t 검정',
      }],
    });
    expect(report.resultParagraphs[0]).toContain('차이는 통계적으로 유의하지 않았다');
    expect(report.resultParagraphs[0]).not.toContain('긍정적인 방향');
  });
});

describe('buildAcademicReport — 영역별 인원·비율 변화 문단', () => {
  const proportionChange = {
    readiness: {
      n: 4, level: 'proportionOnly', canReachSignificance: false,
      label: '비율 변화로만 해석',
      method: '기술통계(영역별 인원·비율 변화)',
      methodNote: '유의성 검정을 적용하지 않습니다.',
      detail: '대응 표본이 4명이어서 유의성 검정이 통계적으로 의미를 갖기 어렵습니다.',
    },
    dominantArea: {
      preTotal: 10, postTotal: 10,
      rows: [{ id: 'comfortableHigh', label: '편안&에너지↑', preCount: 3, preRate: 30, postCount: 7, postRate: 70, countDelta: 4, rateDelta: 40 }],
    },
    comfortBand: {
      preTotal: 10, postTotal: 10,
      rows: [{ id: 'watch', label: '편안 30% 미만', preCount: 5, preRate: 50, postCount: 1, postRate: 10, countDelta: -4, rateDelta: -40 }],
    },
  };

  const baseArgs = {
    analysisTarget: '마음초 4학년 1반',
    prePeriod: '2026년 3월', postPeriod: '2026년 6월',
    totalStudents: 10, preParticipants: 10, postParticipants: 10,
    pairedN: 4, coverage: 40, comparisons: [], pairedComparisons: [],
  };

  it('표본 크기에 따라 적용한 분석 방법을 명시한다', () => {
    const report = buildAcademicReport({ ...baseArgs, proportionChange });
    expect(report.proportionChangeText).toContain('표본 크기에 따라 분석 방법을 달리 적용하였다');
    expect(report.proportionChangeText).toContain('기술통계(영역별 인원·비율 변화)');
    expect(report.fullText).toContain('영역별 인원·비율 변화');
  });

  it('"몇 명(몇 %)에서 몇 명(몇 %)로" 형식으로 서술해 그대로 옮겨 쓸 수 있다', () => {
    const report = buildAcademicReport({ ...baseArgs, proportionChange });
    expect(report.proportionChangeText).toContain('사전 3명(30.00%)에서 사후 7명(70.00%)로 증가하였다');
    expect(report.proportionChangeText).toContain('+4명, 40.00%p');
    // 감소도 방향을 정확히 표기한다.
    expect(report.proportionChangeText).toContain('사전 5명(50.00%)에서 사후 1명(10.00%)로 감소하였다');
  });

  it('proportionChange가 없으면 해당 문단을 넣지 않는다', () => {
    const report = buildAcademicReport(baseArgs);
    expect(report.proportionChangeText).toBe('');
    expect(report.fullText).not.toContain('영역별 인원·비율 변화');
  });
});

describe('buildAcademicReport — 두 시점에 모두 참여한 학생만 분석', () => {
  it('동일 학생 기준과 실제 측정 월을 밝히고, 집단 비교 문구와 없는 자료 문단은 넣지 않는다', () => {
    const report = buildAcademicReport({
      analysisTarget: '마음초 4학년 1반', prePeriod: '2026년 3월', postPeriod: '2026년 11월',
      pairedN: 8, comparisons: [], pairedOnly: true, reliability: null,
      qualitative: { sct: { preCount: 8, postCount: 8 }, htp: null },
      measurementPlan: [{ id: 'sct', label: 'SCT', preMonth: '2026-04', postMonth: '2026-10', keys: new Set(['a', 'b']) }],
    });
    expect(report.method).toContain('SCT 2026년 4월→2026년 10월(두 시점 모두 참여 2명)');
    expect(report.method).toContain('80% 이상이 참여한 달을 우선');
    expect(report.method).not.toContain('부분중첩');
    expect(report.validation).toContain('동일 학생만 분석');
    expect(report.qualitativeText).toContain('SCT 자료는 사전 8건');
    expect(report.qualitativeText).not.toContain('HTP');
    expect(report.fullText).not.toContain('척도 신뢰도');
    expect(report.fullText).not.toContain('집단 사전·사후 결과');
    expect(report.limitations).toContain('단일집단 사전·사후 비교');
  });
});
