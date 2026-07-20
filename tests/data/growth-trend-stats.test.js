import { describe, it, expect } from 'vitest';
import {
  getMonthList, getResearchPeriods, formatMonth, getStudentKey, getStudentName, getStudentGrade, getStudentClass,
  calcMonthlyRiskDistribution, calcStudentLevelStats, calcDescriptiveStats, calcPrePostComparison, wilcoxonTest,
  normalCDF, calcParticipationRate, calcCorrelationMatrix, spearmanCorr, calcRCI, calcEmotionFamilyComparison,
} from '../../src/data/growth-trend-stats.js';

describe('getMonthList', () => {
  it('lists every YYYY-MM between start and end inclusive', () => {
    expect(getMonthList('2026-03', '2026-06')).toEqual(['2026-03', '2026-04', '2026-05', '2026-06']);
  });

  it('rolls over the year boundary', () => {
    expect(getMonthList('2025-11', '2026-02')).toEqual(['2025-11', '2025-12', '2026-01', '2026-02']);
  });

  it('returns a single month when start equals end', () => {
    expect(getMonthList('2026-05', '2026-05')).toEqual(['2026-05']);
  });
});

describe('getResearchPeriods', () => {
  const months = ['2026-01', '2026-02', '2026-03', '2026-04'];

  it('defaults pre to the first month and post to the last month', () => {
    expect(getResearchPeriods(months, {})).toEqual({ preMonths: ['2026-01'], postMonths: ['2026-04'] });
  });

  it('returns empty arrays when there are no months', () => {
    expect(getResearchPeriods([], {})).toEqual({ preMonths: [], postMonths: [] });
  });

  it('respects explicit pre/post range overrides', () => {
    const result = getResearchPeriods(months, {
      researchPreStart: '2026-01', researchPreEnd: '2026-02',
      researchPostStart: '2026-03', researchPostEnd: '2026-04',
    });
    expect(result).toEqual({ preMonths: ['2026-01', '2026-02'], postMonths: ['2026-03', '2026-04'] });
  });
});

describe('formatMonth', () => {
  it('formats YYYY-MM as "Y년 M월"', () => {
    expect(formatMonth('2026-03')).toBe('2026년 3월');
  });
});

describe('student field getters', () => {
  it('getStudentKey prefers studentId, then student.*, then top-level fields', () => {
    expect(getStudentKey({ studentId: 'abc' })).toBe('abc');
    expect(getStudentKey({ student: { grade: 4, class: 1, number: 7 } })).toBe('4-1-7');
    expect(getStudentKey({ grade: 5, class: 2, number: 3 })).toBe('5-2-3');
  });

  it('getStudentName prefers studentName, then student.name, then name, then a placeholder', () => {
    expect(getStudentName({ studentName: 'A' })).toBe('A');
    expect(getStudentName({ student: { name: 'B' } })).toBe('B');
    expect(getStudentName({ name: 'C' })).toBe('C');
    expect(getStudentName({})).toBe('이름 없음');
  });

  it('getStudentGrade/getStudentClass parse to integers with a 0 fallback', () => {
    expect(getStudentGrade({ grade: '4' })).toBe(4);
    expect(getStudentGrade({})).toBe(0);
    expect(getStudentClass({ student: { class: '2' } })).toBe(2);
    expect(getStudentClass({})).toBe(0);
  });
});

describe('calcMonthlyRiskDistribution', () => {
  const classify = (emotion) => (emotion === 'happy' ? 'positive' : emotion === 'sad' ? 'negative' : 'neutral');
  const getMonth = (date) => date;

  it('buckets students into risk tiers by positive/negative rate per month', () => {
    const emotionData = [
      { studentId: 's1', date: '2026-01', emotion: 'happy' },
      { studentId: 's1', date: '2026-01', emotion: 'happy' },
      { studentId: 's2', date: '2026-01', emotion: 'sad' },
      { studentId: 's2', date: '2026-01', emotion: 'sad' },
    ];
    const result = calcMonthlyRiskDistribution(['2026-01'], emotionData, classify, getMonth);
    expect(result.excellent).toEqual([1]);
    expect(result.danger).toEqual([1]);
  });

  it('returns all-zero arrays for a month with no data', () => {
    const result = calcMonthlyRiskDistribution(['2026-02'], [], classify, getMonth);
    expect(result).toEqual({ excellent: [0], good: [0], normal: [0], attention: [0], danger: [0] });
  });
});

describe('calcStudentLevelStats', () => {
  const classify = (emotion) => (emotion === 'happy' ? 'positive' : 'negative');
  const getMonth = (date) => date;

  it('computes pre/post metrics and flags students with too few paired records', () => {
    const emotionData = [
      { studentId: 's1', date: '2026-01', emotion: 'happy', intensity: 4 },
      { studentId: 's1', date: '2026-01', emotion: 'happy', intensity: 5 },
      { studentId: 's1', date: '2026-03', emotion: 'sad', intensity: 2 },
      { studentId: 's1', date: '2026-03', emotion: 'sad', intensity: 1 },
      { studentId: 's2', date: '2026-01', emotion: 'happy', intensity: 3 },
    ];
    const result = calcStudentLevelStats(
      { emotionData, worryData: [], relationshipData: [] },
      { preMonths: ['2026-01'], postMonths: ['2026-03'] },
      classify,
      getMonth,
    );
    expect(result).toHaveLength(2);
    const paired = result.find((student) => student.key === 's1');
    const incomplete = result.find((student) => student.key === 's2');
    expect(paired.pre.posRate).toBe(100);
    expect(paired.post.posRate).toBe(0);
    expect(paired.pre.negRate).toBe(0);
    expect(paired.post.negRate).toBe(100);
    expect(paired.pre.diversityRate).toBe(50);
    expect(paired.post.diversityRate).toBe(50);
    expect(paired.pairedEligible).toBe(true);
    expect(incomplete.pairedEligible).toBe(false);
  });

  it('folds in worry and relationship counts by pre/post period', () => {
    const emotionData = [
      { studentId: 's1', date: '2026-01', emotion: 'happy', intensity: 4 },
      { studentId: 's1', date: '2026-01', emotion: 'happy', intensity: 4 },
      { studentId: 's1', date: '2026-03', emotion: 'happy', intensity: 4 },
      { studentId: 's1', date: '2026-03', emotion: 'happy', intensity: 4 },
    ];
    const worryData = [
      { studentId: 's1', createdAt: new Date(2026, 0, 15) },
      { studentId: 's1', createdAt: new Date(2026, 2, 15) },
    ];
    const relationshipData = [
      { studentId: 's1', month: '2026-01' },
    ];
    const result = calcStudentLevelStats(
      { emotionData, worryData, relationshipData },
      { preMonths: ['2026-01'], postMonths: ['2026-03'] },
      classify,
      getMonth,
    );
    expect(result[0].pre.worry).toBe(1);
    expect(result[0].post.worry).toBe(1);
    expect(result[0].pre.peerSelection).toBe(1);
    expect(result[0].post.peerSelection).toBe(0);
  });

  it('computes four emotion quadrants and combined comfortable/uncomfortable rates', () => {
    const emotionData = [
      { studentId: 's1', date: '2026-01', emotion: '행복해', intensity: 4 },
      { studentId: 's1', date: '2026-01', emotion: '편안해', intensity: 2 },
      { studentId: 's1', date: '2026-01', emotion: '화가 나', intensity: 5 },
      { studentId: 's1', date: '2026-01', emotion: '슬퍼', intensity: 4 },
    ];
    const [student] = calcStudentLevelStats(
      { emotionData, worryData: [], relationshipData: [] },
      { preMonths: ['2026-01'], postMonths: ['2026-03'] },
      () => 'neutral',
      getMonth,
    );

    expect(student.pre.comfortableHighRate).toBe(25);
    expect(student.pre.comfortableLowRate).toBe(25);
    expect(student.pre.uncomfortableHighRate).toBe(25);
    expect(student.pre.uncomfortableLowRate).toBe(25);
    expect(student.pre.comfortableRate).toBe(50);
    expect(student.pre.uncomfortableRate).toBe(50);
    expect(student.pre.highIntensityDiscomfortRate).toBe(50);
  });
});

describe('calcEmotionFamilyComparison', () => {
  it('summarizes only emotion words actually recorded in each period', () => {
    const result = calcEmotionFamilyComparison([
      { date: '2026-03', emotion: '행복해' },
      { date: '2026-03', emotion: '편안해' },
      { date: '2026-06', emotion: '슬퍼' },
      { date: '2026-06', emotion: '슬퍼' },
      { date: '2026-06', emotion: '등록되지 않은 단어' },
    ], { preMonths: ['2026-03'], postMonths: ['2026-06'] }, (date) => date);

    expect(result.pre.vocabularyCount).toBe(2);
    expect(result.post.vocabularyCount).toBe(1);
    expect(result.post.total).toBe(2);
    expect(result.rows.find((row) => row.key === 'sad').postRate).toBe(100);
  });
});

describe('calcDescriptiveStats', () => {
  it('computes mean/sd/median for pre and post groups', () => {
    const studentStats = [
      { pre: { posRate: 50 }, post: { posRate: 70 } },
      { pre: { posRate: 60 }, post: { posRate: 80 } },
    ];
    const desc = calcDescriptiveStats(studentStats, ['2026-01'], ['2026-03']);
    const posRateRow = desc.rows.find((r) => r.key === 'posRate');
    expect(posRateRow.pre.m).toBe('55.00');
    expect(posRateRow.post.m).toBe('75.00');
    expect(desc.prePeriod).toBe('2026년 1월 ~ 2026년 1월');
    expect(desc.postPeriod).toBe('2026년 3월 ~ 2026년 3월');
  });

  it('returns "-" placeholders when a variable has no valid values', () => {
    const studentStats = [{ pre: { posRate: null }, post: { posRate: null } }];
    const desc = calcDescriptiveStats(studentStats, [], []);
    const posRateRow = desc.rows.find((r) => r.key === 'posRate');
    expect(posRateRow.pre).toEqual({ m: '-', sd: '-', mdn: '-', values: [] });
    expect(desc.prePeriod).toBe('-');
  });
});

describe('wilcoxonTest / normalCDF', () => {
  it('returns a non-significant default for fewer than 3 non-zero diffs', () => {
    expect(wilcoxonTest([1, -1])).toMatchObject({ W: 0, p: 1.0, rankBiserial: 0, effectiveN: 2 });
  });

  it('computes a small p-value for a consistent, all-positive set of diffs', () => {
    const result = wilcoxonTest([5, 6, 7, 8, 9, 10]);
    expect(result.p).toBeLessThan(0.05);
    expect(result.rankBiserial).toBe(1);
  });

  it('normalCDF approximates the standard normal CDF at 0 and is symmetric', () => {
    expect(normalCDF(0)).toBeCloseTo(0.5, 1);
    expect(normalCDF(1.96) + normalCDF(-1.96)).toBeCloseTo(1, 1);
  });
});

describe('calcPrePostComparison', () => {
  it('flags insufficient data when fewer than 3 valid pairs exist', () => {
    const studentStats = [
      { pre: { posRate: 50 }, post: { posRate: 60 } },
      { pre: { posRate: 40 }, post: { posRate: 45 } },
    ];
    const result = calcPrePostComparison(studentStats);
    const posRateResult = result.find((r) => r.key === 'posRate');
    expect(posRateResult.insufficient).toBe(true);
    expect(posRateResult.n).toBe(2);
  });

  it('computes rank-biserial effect size and favorable direction with consistent improvement', () => {
    const studentStats = Array.from({ length: 6 }, (_, i) => ({
      pre: { posRate: 40, intensity: null, diversity: null, count: null, worry: null },
      post: { posRate: 40 + (i + 1) * 5, intensity: null, diversity: null, count: null, worry: null },
    }));
    const result = calcPrePostComparison(studentStats);
    const posRateResult = result.find((r) => r.key === 'posRate');
    expect(posRateResult.insufficient).toBe(false);
    expect(posRateResult.rankBiserial).toBeGreaterThan(0);
    expect(posRateResult.favorableChange).toBe('favorable');
    expect(posRateResult.preMedian).toBe(40);
    expect(posRateResult.preIQR).toBe(0);
    expect(posRateResult.postIQR).toBe(12.5);
    expect(['매우 작음', '작음', '중간', '큼']).toContain(posRateResult.effectLabel);
  });

  it('excludes students who do not have at least two records in both periods', () => {
    const studentStats = [
      { pairedEligible: true, pre: { posRate: 40 }, post: { posRate: 50 } },
      { pairedEligible: true, pre: { posRate: 45 }, post: { posRate: 55 } },
      { pairedEligible: true, pre: { posRate: 50 }, post: { posRate: 60 } },
      { pairedEligible: false, pre: { posRate: 0 }, post: { posRate: 100 } },
    ];
    const result = calcPrePostComparison(studentStats).find((row) => row.key === 'posRate');
    expect(result.n).toBe(3);
  });
});

describe('calcParticipationRate', () => {
  it('computes active student count and participation rate per month', () => {
    const emotionData = [
      { studentId: 's1', date: '2026-01' },
      { studentId: 's2', date: '2026-01' },
      { studentId: 's1', date: '2026-01' },
    ];
    const result = calcParticipationRate(['2026-01'], [{}, {}, {}, {}], emotionData, (d) => d);
    expect(result).toEqual([{ month: '2026-01', activeCount: 2, totalStudents: 4, rate: 50 }]);
  });

  it('falls back to a total of 1 student to avoid division by zero', () => {
    const result = calcParticipationRate(['2026-01'], [], [], (d) => d);
    expect(result[0].totalStudents).toBe(1);
  });
});

describe('spearmanCorr / calcCorrelationMatrix', () => {
  it('returns 1 for perfectly correlated increasing sequences', () => {
    expect(spearmanCorr([1, 2, 3, 4], [10, 20, 30, 40])).toBe(1);
  });

  it('returns -1 for perfectly anti-correlated sequences', () => {
    expect(spearmanCorr([1, 2, 3, 4], [40, 30, 20, 10])).toBe(-1);
  });

  it('returns 0 for fewer than 3 data points', () => {
    expect(spearmanCorr([1, 2], [1, 2])).toBe(0);
  });

  it('calcCorrelationMatrix returns a 5x5 matrix with 1.0 on the diagonal', () => {
    const studentStats = [
      { pre: { posRate: 50, intensity: 3, diversity: 2, count: 5, worry: 1 }, post: { posRate: 60, intensity: 4, diversity: 3, count: 6, worry: 0 } },
      { pre: { posRate: 40, intensity: 2, diversity: 1, count: 4, worry: 2 }, post: { posRate: 30, intensity: 2, diversity: 1, count: 3, worry: 3 } },
      { pre: { posRate: 70, intensity: 4, diversity: 3, count: 7, worry: 0 }, post: { posRate: 80, intensity: 5, diversity: 4, count: 8, worry: 0 } },
    ];
    const corr = calcCorrelationMatrix(studentStats);
    expect(corr.labels).toHaveLength(5);
    expect(corr.matrix).toHaveLength(5);
    corr.matrix.forEach((row, i) => expect(row[i]).toBe(1.0));
  });
});

describe('calcRCI', () => {
  it('returns a zeroed shape when fewer than 3 valid pairs exist', () => {
    const result = calcRCI([{ pre: { posRate: 50 }, post: { posRate: 60 } }]);
    expect(result).toEqual({ improved: 0, stable: 0, worsened: 0, details: [], sdPre: 0, se: 0 });
  });

  it('categorizes students as improved/stable/worsened based on RCI threshold', () => {
    const studentStats = [
      { pre: { posRate: 30 }, post: { posRate: 30 } },
      { pre: { posRate: 40 }, post: { posRate: 42 } },
      { pre: { posRate: 50 }, post: { posRate: 95 } },
      { pre: { posRate: 60 }, post: { posRate: 5 } },
    ];
    const result = calcRCI(studentStats);
    expect(result.improved + result.stable + result.worsened).toBe(4);
    expect(result.details).toHaveLength(4);
  });
});
