import { describe, it, expect } from 'vitest';
import { classifyStudent, calculateVariance } from '../../src/data/analysis-engine.js';
import {
  getMonthlyEmotions, getPreviousMonthEmotions, analyzeStudentEmotions, calculateEmotionVariance,
  calculateEmotionStability, checkConsecutiveNegativeEmotions, analyzeEmotionAlerts,
  createStudentProfileForClassification, analyzeGrowthPoints, calculateCommunicationLevel,
} from '../../src/data/student-emotion-classification.js';

const classify = (emotion) => {
  const positive = ['행복해', '편안해'];
  const negative = ['슬퍼', '화가 나'];
  if (positive.includes(emotion)) return 'positive';
  if (negative.includes(emotion)) return 'negative';
  return 'neutral';
};

const NOW = new Date(2026, 5, 15); // 2026-06-15

describe('getMonthlyEmotions / getPreviousMonthEmotions', () => {
  const emotions = [
    { date: '2026-06-01', emotion: '행복해' },
    { date: '2026-05-20', emotion: '슬퍼' },
    { date: '2026-04-10', emotion: '행복해' },
  ];

  it('filters to the current month', () => {
    expect(getMonthlyEmotions(emotions, NOW)).toEqual([{ date: '2026-06-01', emotion: '행복해' }]);
  });

  it('filters to the previous month', () => {
    expect(getPreviousMonthEmotions(emotions, NOW)).toEqual([{ date: '2026-05-20', emotion: '슬퍼' }]);
  });

  it('handles the January-to-previous-December year rollover', () => {
    const jan = new Date(2026, 0, 15);
    const decEmotions = [{ date: '2025-12-20', emotion: '행복해' }];
    expect(getPreviousMonthEmotions(decEmotions, jan)).toEqual(decEmotions);
  });
});

describe('analyzeStudentEmotions', () => {
  it('returns an empty-shape result for no recent records', () => {
    const result = analyzeStudentEmotions([{ date: '2020-01-01', emotion: '행복해' }], classify, NOW);
    expect(result.totalRecords).toBe(0);
  });

  it('computes positive ratio, average intensity, and top emotions', () => {
    const emotions = [
      { date: '2026-06-10', emotion: '행복해', intensity: 5 },
      { date: '2026-06-11', emotion: '행복해', intensity: 3 },
      { date: '2026-06-12', emotion: '슬퍼', intensity: 4 },
    ];
    const result = analyzeStudentEmotions(emotions, classify, NOW);
    expect(result.totalRecords).toBe(3);
    expect(result.positiveRatio).toBe(67);
    expect(result.topEmotions[0]).toEqual({ name: '행복해', count: 2 });
  });
});

describe('calculateEmotionVariance', () => {
  it('returns 0 for empty input', () => {
    expect(calculateEmotionVariance([], classify)).toBe(0);
  });

  it('returns 0 for a single record', () => {
    expect(calculateEmotionVariance([{ emotion: '행복해', intensity: 3 }], classify)).toBe(0);
  });

  it('returns 0 for perfectly consistent positive emotions', () => {
    const emotions = [
      { emotion: '행복해', intensity: 4 },
      { emotion: '행복해', intensity: 4 },
    ];
    expect(calculateEmotionVariance(emotions, classify)).toBe(0);
  });

  it('returns a positive value for mixed emotions', () => {
    const emotions = [
      { emotion: '행복해', intensity: 5 },
      { emotion: '슬퍼', intensity: 5 },
    ];
    expect(calculateEmotionVariance(emotions, classify)).toBeGreaterThan(0);
  });
});

describe('calculateEmotionStability', () => {
  it('reports "분석 대기중" with no records this month', () => {
    expect(calculateEmotionStability([], classify, NOW)).toEqual({ level: '분석 대기중', stars: 0 });
  });

  it('reports "데이터 부족" with fewer than 3 records this month', () => {
    const emotions = [{ date: '2026-06-01', emotion: '행복해', intensity: 3 }];
    expect(calculateEmotionStability(emotions, classify, NOW)).toEqual({ level: '데이터 부족', stars: 1 });
  });

  it('reports "매우 안정적" for consistent emotions', () => {
    const emotions = [
      { date: '2026-06-01', emotion: '행복해', intensity: 4 },
      { date: '2026-06-02', emotion: '행복해', intensity: 4 },
      { date: '2026-06-03', emotion: '행복해', intensity: 4 },
    ];
    expect(calculateEmotionStability(emotions, classify, NOW)).toEqual({ level: '매우 안정적', stars: 5 });
  });
});

describe('checkConsecutiveNegativeEmotions', () => {
  it('counts the longest consecutive run of negative emotions', () => {
    const emotions = [
      { emotion: '행복해' }, { emotion: '슬퍼' }, { emotion: '화가 나' }, { emotion: '슬퍼' }, { emotion: '행복해' },
    ];
    expect(checkConsecutiveNegativeEmotions(emotions, classify)).toBe(3);
  });

  it('returns 0 when there are no negative emotions', () => {
    expect(checkConsecutiveNegativeEmotions([{ emotion: '행복해' }], classify)).toBe(0);
  });
});

describe('analyzeEmotionAlerts', () => {
  it('returns the no-data shape for no records this month', () => {
    const result = analyzeEmotionAlerts([], classify, NOW);
    expect(result.classification).toBe('normal');
    expect(result.summary).toBe('데이터 없음');
  });

  it('classifies as at-risk with 5+ high-intensity negative risk signals', () => {
    const emotions = Array.from({ length: 5 }, (_, i) => ({
      date: `2026-06-0${i + 1}`, emotion: '슬퍼', intensity: 5,
    }));
    const result = analyzeEmotionAlerts(emotions, classify, NOW);
    expect(result.classification).toBe('at-risk');
    expect(result.riskCount).toBe(5);
  });

  it('classifies as improving when positives outweigh negatives with few risk signals and high participation', () => {
    // Daily records 06-01 through 06-15 (high participation rate), mostly positive,
    // with negatives spread out (never 3+ in a row) and low intensity (no risk signals).
    const pattern = ['행복해', '행복해', '슬퍼'];
    const emotions = Array.from({ length: 15 }, (_, i) => ({
      date: `2026-06-${String(i + 1).padStart(2, '0')}`,
      emotion: pattern[i % pattern.length],
      intensity: 2,
    }));
    const result = analyzeEmotionAlerts(emotions, classify, NOW);
    expect(result.classification).toBe('improving');
  });
});

describe('createStudentProfileForClassification + classifyStudent (analysis-engine.js reuse)', () => {
  it('builds a profile that classifyStudent can classify as at-risk', () => {
    const recent = Array.from({ length: 5 }, (_, i) => ({
      date: `2026-06-0${i + 1}`, emotion: '슬퍼', intensity: 5,
    }));
    const profile = createStudentProfileForClassification(recent, recent, classify, calculateVariance, NOW);
    expect(classifyStudent(profile)).toBe('at-risk');
  });

  it('computes participationRate based on days since the first record', () => {
    const recent = [{ date: '2026-06-15', emotion: '행복해', intensity: 3 }];
    const profile = createStudentProfileForClassification(recent, recent, classify, calculateVariance, NOW);
    expect(profile.statistics.participationRate).toBe(100);
  });
});

describe('analyzeGrowthPoints', () => {
  it('returns the no-data message when there are no records this month', () => {
    const result = analyzeGrowthPoints([], classify, classifyStudent, calculateVariance, NOW);
    expect(result.main).toBe('데이터 없음');
  });

  it('returns the at-risk growth point message with the risk count', () => {
    const emotions = Array.from({ length: 5 }, (_, i) => ({
      date: `2026-06-0${i + 1}`, emotion: '슬퍼', intensity: 5,
    }));
    const result = analyzeGrowthPoints(emotions, classify, classifyStudent, calculateVariance, NOW);
    expect(result.main).toBe('🔴 위험형');
    expect(result.detail).toContain('위험신호 5건');
  });
});

describe('calculateCommunicationLevel', () => {
  it('starts at level 1 with 0 activity', () => {
    const result = calculateCommunicationLevel({
      myPostsCount: 0, myCommentsCount: 0, helpfulCommentsCount: 0, receivedReactionsCount: 0, solvedPostsCount: 0,
    });
    expect(result.level).toBe(1);
    expect(result.levelName).toBe('새싹 소통러');
  });

  it('reaches the max level (6) at 300+ points with no next-level target', () => {
    const result = calculateCommunicationLevel({
      myPostsCount: 30, myCommentsCount: 0, helpfulCommentsCount: 0, receivedReactionsCount: 0, solvedPostsCount: 0,
    });
    expect(result.score).toBe(300);
    expect(result.level).toBe(6);
    expect(result.nextLevelScore).toBeNull();
    expect(result.progress).toBe(100);
  });

  it('awards badges based on activity thresholds', () => {
    const result = calculateCommunicationLevel({
      myPostsCount: 10, myCommentsCount: 0, helpfulCommentsCount: 5, receivedReactionsCount: 0, solvedPostsCount: 0,
    });
    expect(result.badges.map((b) => b.name)).toEqual(expect.arrayContaining(['고민 나눔이', '도움 천사']));
  });
});
