import { describe, expect, it } from 'vitest';
import {
  exactWilcoxonSignedRank, pairedNumericResult, holmAdjust, exactMcNemar,
  buildBigFiveResults, buildRelationshipResults, buildQualitativeResults,
  buildBigFiveReliability, buildBigFiveCompositionResults, partiallyOverlappingNumericResult,
} from '../../src/data/research-analysis.js';

describe('research analysis engine', () => {
  it('uses the exact signed-rank distribution for a small paired sample', () => {
    const result = exactWilcoxonSignedRank([1, 2, 3]);
    expect(result.W).toBe(0);
    expect(result.p).toBe(0.25);
    expect(result.rankBiserial).toBe(1);
  });

  it('returns bootstrap CI and exact test metadata for numeric pairs', () => {
    // 유효 대응 6쌍 이상이어야 정확검정이 적용된다(그 아래는 검정 미실시 계층).
    const result = pairedNumericResult({
      key: 'x', label: '지표', family: 'core',
      pairs: [1, 2, 3, 4, 5, 6].map((pre) => ({ pre, post: pre + 2 })),
    });
    expect(result.testTier).toBe('exact');
    expect(result.testName).toContain('정확 Wilcoxon');
    expect(result.ciLow).toBe(2);
    expect(result.ciHigh).toBe(2);
  });

  // 표본 크기에 따라 검정 방법이 실제로 달라지는지 — 라벨만 바뀌는 게 아니라 계층과 p 처리까지.
  it('유효 대응이 6쌍 미만이면 검정을 실시하지 않고 p를 비운다', () => {
    const result = pairedNumericResult({
      key: 'x', label: '지표', family: 'core',
      pairs: [1, 2, 3, 4, 5].map((pre) => ({ pre, post: pre + 2 })),
    });
    expect(result.testTier).toBe('belowMinimum');
    expect(result.nonInferential).toBe(true);
    expect(result.rawP).toBeNull();
    expect(result.significant).toBe(false);
    expect(result.testName).toContain('검정 미실시');
    // 전원이 같은 방향으로 변했지만 유의 판정이 불가능한 구간이므로 유의로 표시하면 안 된다.
    expect(result.testNote).toContain('2/2^5');
  });

  it('유효 대응이 25쌍을 넘으면 정규근사로 전환한다', () => {
    const pairs = Array.from({ length: 30 }, (_, index) => ({ pre: index + 1, post: index + 3 }));
    const result = pairedNumericResult({ key: 'x', label: '지표', family: 'core', pairs });
    expect(result.testTier).toBe('normalApprox');
    expect(result.testName).toContain('정규근사');
    expect(Number.isFinite(result.rawP)).toBe(true);
    expect(result.rawP).toBeGreaterThan(0);
  });

  it('대표본에서도 p가 0으로 붕괴하지 않는다(2^n 오버플로 회귀 방지)', () => {
    // n이 1024를 넘으면 2**n이 Infinity가 되어 정확검정 p가 0이 되던 버그.
    // 증가·감소가 거의 반반이면 참값 p는 1에 가깝다. 정확검정 경로였다면 2**1100이
    // Infinity가 되어 p가 0으로 떨어지고 전부 "유의"로 잘못 판정된다.
    const pairs = Array.from({ length: 1100 }, (_, index) => ({
      pre: 50,
      post: index % 2 === 0 ? 51 : 49,
    }));
    const result = pairedNumericResult({ key: 'x', label: '지표', family: 'core', pairs });
    expect(result.testTier).toBe('normalApprox');
    expect(Number.isFinite(result.rawP)).toBe(true);
    expect(result.rawP).toBeGreaterThan(0.05);
    expect(result.significant).toBe(false);
  });

  it('uses paired and unpaired observations in a partially overlapping comparison', () => {
    const pre = new Map([[1, 73], [2, 82], [3, 74], [4, 59], [5, 49], [7, 42], [8, 71], [10, 39], [15, 59], [16, 85]]);
    const post = new Map([[1, 72], [3, 89], [4, 78], [5, 64], [6, 83], [7, 42], [8, 76], [9, 79], [10, 89], [11, 67], [12, 82], [13, 85], [14, 92], [15, 63]]);
    const ids = new Set([...pre.keys(), ...post.keys()]);
    const result = partiallyOverlappingNumericResult({
      key: 'partial', label: '부분중첩', family: 'core',
      observations: [...ids].map((id) => ({ pre: pre.get(id), post: post.get(id) })),
    });

    expect(result).toMatchObject({ preN: 10, postN: 14, pairedN: 8, preOnlyN: 2, postOnlyN: 6 });
    expect(result.t).toBeCloseTo(2.276, 2);
    expect(result.df).toBeCloseTo(10.365, 2);
    expect(result.rawP).toBeCloseTo(0.045, 2);
  });

  it('supports a class that has newcomers only at post measurement', () => {
    const observations = Array.from({ length: 15 }, (_, index) => ({ pre: index + 1, post: index + 2 }));
    observations.push(...Array.from({ length: 7 }, (_, index) => ({ pre: null, post: 17 + index })));
    const result = partiallyOverlappingNumericResult({
      key: 'newcomers', label: '신규 학생 포함', family: 'core', observations,
    });

    expect(result).toMatchObject({ preN: 15, postN: 22, pairedN: 15, preOnlyN: 0, postOnlyN: 7, insufficient: false });
    expect(result.rawP).toBeGreaterThanOrEqual(0);
    expect(result.rawP).toBeLessThanOrEqual(1);
  });

  it('uses all students when the pre and post cohorts do not overlap', () => {
    const result = partiallyOverlappingNumericResult({
      key: 'independent-cohorts', label: '비중첩 집단', family: 'core',
      observations: [
        { pre: 10, post: null }, { pre: 12, post: null }, { pre: 14, post: null },
        { pre: null, post: 15 }, { pre: null, post: 18 }, { pre: null, post: 21 },
      ],
    });

    expect(result).toMatchObject({
      preN: 3, postN: 3, pairedN: 0, preOnlyN: 3, postOnlyN: 3,
      insufficient: false, testName: 'Welch 독립표본 t 검정',
    });
    expect(result.rawP).toBeGreaterThanOrEqual(0);
    expect(result.rawP).toBeLessThanOrEqual(1);
  });

  it('does not claim significance when both cohorts have zero variance', () => {
    const result = partiallyOverlappingNumericResult({
      key: 'zero-variance', label: '분산 없음', family: 'core',
      observations: [
        { pre: 10, post: 20 }, { pre: 10, post: 20 }, { pre: 10, post: 20 },
      ],
    });

    expect(result).toMatchObject({
      nonInferential: true, significant: false, rawP: null,
      testName: '분산 0 · 추론 불가',
    });
    expect(result.ciLow).toBeNull();
    expect(result.hedgesG).toBeNull();
  });

  it('applies monotonic Holm adjustment', () => {
    const rows = [{ rawP: 0.01 }, { rawP: 0.03 }, { rawP: 0.04 }].map((row, index) => ({ ...row, key: index }));
    holmAdjust(rows);
    expect(rows.map((row) => row.adjustedP)).toEqual([0.03, 0.06, 0.06]);
  });

  it('calculates the exact McNemar p value from discordant pairs', () => {
    const result = exactMcNemar([true, true, true, true], [false, false, false, true]);
    expect(result).toMatchObject({ preOnly: 3, postOnly: 0, discordant: 3, p: 0.25 });
  });

  it('pairs Big Five scores by student and month', () => {
    const records = ['pre', 'post'].flatMap((period) => Array.from({ length: 3 }, (_, index) => ({
      studentNumber: index + 1, grade: 4, class: 1, timestamp: period === 'pre' ? '2026-03-01' : '2026-07-01',
      scores: { extraversion: period === 'pre' ? 2 + index : 3 + index, agreeableness: 3, conscientiousness: 3, neuroticism: 3, openness: 3 },
    })));
    const rows = buildBigFiveResults({ personalityTests: records, students: [], preMonth: '2026-03', postMonth: '2026-07', getMonthFromDate: (date) => date.slice(0, 7) });
    expect(rows.find((row) => row.key === 'big5-extraversion')).toMatchObject({ n: 3, preMean: 3, postMean: 4 });
  });

  it('includes post-only students in the Big Five composition comparison', () => {
    const scores = { extraversion: 3, agreeableness: 3, conscientiousness: 3, neuroticism: 3, openness: 3 };
    const records = [1, 2, 3].flatMap((studentNumber) => [
      { studentNumber, grade: 4, class: 1, timestamp: '2026-03-01', scores },
      { studentNumber, grade: 4, class: 1, timestamp: '2026-07-01', scores: { ...scores, extraversion: 4 } },
    ]);
    records.push({ studentNumber: 4, grade: 4, class: 1, timestamp: '2026-07-01', scores: { ...scores, extraversion: 5 } });
    const rows = buildBigFiveCompositionResults({
      personalityTests: records, students: [], preMonth: '2026-03', postMonth: '2026-07', getMonthFromDate: (date) => date.slice(0, 7),
    });

    expect(rows.find((row) => row.key === 'composition-big5-extraversion'))
      .toMatchObject({ preN: 3, postN: 4, pairedN: 3, preOnlyN: 0, postOnlyN: 1, insufficient: false });
  });

  it('reports reliability as unavailable when item responses are missing', () => {
    const reliability = buildBigFiveReliability({
      personalityTests: [{ studentNumber: 1, grade: 4, class: 1, timestamp: '2026-03-01', scores: {} }],
      students: [], preMonth: '2026-03', postMonth: '2026-07', getMonthFromDate: (date) => date.slice(0, 7),
    });
    expect(reliability[0]).toMatchObject({ preN: 0, postN: 0, preAlpha: null, postAlpha: null });
  });

  it('builds descriptive network and qualitative comparisons', () => {
    const students = [{ id: 'a', number: 1, name: 'A' }, { id: 'b', number: 2, name: 'B' }];
    const relationshipData = [
      { studentNumber: 1, month: '2026-03', choices: { play: ['b'], avoid: [] } },
      { studentNumber: 2, month: '2026-03', choices: { play: ['a'], avoid: [] } },
      { studentNumber: 1, month: '2026-07', choices: { play: ['b'], avoid: ['b'] } },
      { studentNumber: 2, month: '2026-07', choices: { play: [], avoid: [] } },
    ];
    const network = buildRelationshipResults({ students, relationshipData, preMonth: '2026-03', postMonth: '2026-07' });
    expect(network.rows.find((row) => row.key === 'reciprocity')).toMatchObject({ pre: 100, post: 0 });
    expect(network.rows.find((row) => row.key === 'avoid').post).toBe(1);

    const qualitative = buildQualitativeResults({
      sctTests: [{ date: '2026-03-01', analysis: { categoryStatus: { family: 'good' } } }],
      htpTests: [{ date: '2026-07-01', analysis: { comprehensive: {} } }],
      preMonth: '2026-03', postMonth: '2026-07', getMonthFromDate: (date) => date.slice(0, 7),
    });
    expect(qualitative.sct.domains[0].pre).toBe('양호 1명');
    expect(qualitative.htp.postAnalyzed).toBe(1);
  });
});
